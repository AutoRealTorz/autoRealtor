import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ATTEMPT_OUTCOME, OPEN_SHOWING_STATUSES, SHOWING_STATUS } from "@/lib/domain";
import { JOURNEY_TASKS } from "@/lib/journey";
import { DEFAULT_BUY_SIDE_COMMISSION_PERCENT } from "@/lib/cashback";
import { rankRealtors, type MatchCandidate } from "@/lib/matching";
import { appendAudit, AUDIT_EVENT } from "@/lib/audit";
import { getOfferTimeoutMinutes } from "@/lib/settings";
import { isOfferExpired, nextEscalation, offerExpiry } from "@/lib/timeouts";
import { occupiedSlotStarts } from "@/lib/slots";
import { isFictionalAgentSeedEnabled } from "@/lib/demo-mode";
import { fictionalAgentWhere, isLaunchAgentEmail } from "@/lib/fictional-agents";
import { NEIGHBOURHOODS } from "@/lib/neighbourhoods";

const HOLD_GRACE_MS = 2 * 60 * 60 * 1000;

type DbClient = Prisma.TransactionClient | typeof prisma;

export class SlotConflictError extends Error {
  constructor(message = "That agent hour is already held.") {
    super(message);
    this.name = "SlotConflictError";
  }
}

function isUniqueConflict(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export type DispatchWindow = {
  neighbourhood: string;
  startsAt: Date;
  durationMinutes: number;
};

export async function loadCandidates(
  excludeShowingId?: string,
  db: DbClient = prisma,
  window?: DispatchWindow,
): Promise<MatchCandidate[]> {
  const overlapPadMs = 24 * 60 * 60 * 1000;
  const windowStart = window ? new Date(window.startsAt.getTime() - overlapPadMs) : new Date(Date.now() - HOLD_GRACE_MS);
  const windowEnd = window
    ? new Date(window.startsAt.getTime() + window.durationMinutes * 60_000 + overlapPadMs)
    : undefined;

  const launchCoverage = !isFictionalAgentSeedEnabled();
  const profiles = await db.realtorProfile.findMany({
    where: {
      active: true,
      ...fictionalAgentWhere(),
      ...(window && !launchCoverage
        ? {
            areas: {
              some: { neighbourhood: window.neighbourhood },
            },
          }
        : {}),
    },
    include: {
      user: true,
      areas: true,
      windows: true,
      showings: {
        where: {
          status: { in: [...OPEN_SHOWING_STATUSES] },
          startsAt: {
            gte: window ? windowStart : new Date(Date.now() - HOLD_GRACE_MS),
            ...(windowEnd ? { lt: windowEnd } : {}),
          },
          ...(excludeShowingId ? { id: { not: excludeShowingId } } : {}),
        },
      },
      slotLocks: {
        where: {
          ...(excludeShowingId ? { showingId: { not: excludeShowingId } } : {}),
          ...(window
            ? {
                slotStart: { gte: windowStart, lt: windowEnd },
              }
            : {}),
        },
      },
    },
  });

  const realtorIds = profiles.map((profile) => profile.id);
  const openLoads =
    realtorIds.length === 0
      ? []
      : await db.showing.groupBy({
          by: ["realtorId"],
          where: {
            realtorId: { in: realtorIds },
            status: { in: [...OPEN_SHOWING_STATUSES] },
            startsAt: { gte: new Date(Date.now() - HOLD_GRACE_MS) },
            ...(excludeShowingId ? { id: { not: excludeShowingId } } : {}),
          },
          _count: { _all: true },
        });
  const loadByRealtor = new Map(openLoads.map((row) => [row.realtorId, row._count._all]));

  return profiles.map((profile) => ({
    id: profile.id,
    name: profile.user.name,
    rating: profile.rating,
    reviewCount: profile.reviewCount,
    active: profile.active,
    licensed: profile.licenceNumber.trim().length > 0,
    serviceAreas:
      launchCoverage && isLaunchAgentEmail(profile.user.email)
        ? [...NEIGHBOURHOODS]
        : profile.areas.map((area) => area.neighbourhood),
    availability: profile.windows.map((availability) => ({
      dayOfWeek: availability.dayOfWeek,
      startMinutes: availability.startMinutes,
      endMinutes: availability.endMinutes,
    })),
    busy: [
      ...profile.showings.map((showing) => ({
        startsAt: showing.startsAt,
        durationMinutes: showing.durationMinutes,
      })),
      ...profile.slotLocks.map((lock) => ({
        startsAt: lock.slotStart,
        durationMinutes: 60,
      })),
    ],
    activeLoad: loadByRealtor.get(profile.id) ?? 0,
  }));
}

export async function releaseShowingSlots(showingId: string, db: DbClient = prisma) {
  await db.realtorSlotLock.deleteMany({ where: { showingId } });
}

export async function acquireShowingSlots(
  db: DbClient,
  realtorId: string,
  showingId: string,
  startsAt: Date,
  durationMinutes: number,
) {
  await db.realtorSlotLock.deleteMany({ where: { showingId } });
  const slots = occupiedSlotStarts(startsAt, durationMinutes);
  try {
    await db.realtorSlotLock.createMany({
      data: slots.map((slotStart) => ({ realtorId, showingId, slotStart })),
    });
  } catch (error) {
    if (isUniqueConflict(error)) {
      throw new SlotConflictError();
    }
    throw error;
  }
}

export async function realtorSlotTaken(
  db: DbClient,
  realtorId: string,
  startsAt: Date,
  durationMinutes: number,
  excludeShowingId?: string,
): Promise<boolean> {
  const slots = occupiedSlotStarts(startsAt, durationMinutes);
  const lock = await db.realtorSlotLock.findFirst({
    where: {
      realtorId,
      slotStart: { in: slots },
      ...(excludeShowingId ? { showingId: { not: excludeShowingId } } : {}),
    },
  });
  if (lock) return true;

  const windowStart = new Date(startsAt.getTime() - 24 * 60 * 60 * 1000);
  const windowEnd = new Date(startsAt.getTime() + durationMinutes * 60_000);
  const overlapping = await db.showing.findFirst({
    where: {
      realtorId,
      status: { in: [...OPEN_SHOWING_STATUSES] },
      startsAt: { gte: windowStart, lt: windowEnd },
      ...(excludeShowingId ? { id: { not: excludeShowingId } } : {}),
    },
  });
  if (!overlapping) return false;

  const others = await db.showing.findMany({
    where: {
      realtorId,
      status: { in: [...OPEN_SHOWING_STATUSES] },
      startsAt: { gte: windowStart, lt: windowEnd },
      ...(excludeShowingId ? { id: { not: excludeShowingId } } : {}),
    },
    select: { startsAt: true, durationMinutes: true },
    take: 50,
  });
  const start = startsAt.getTime();
  const end = start + durationMinutes * 60_000;
  return others.some((showing) => {
    const otherStart = showing.startsAt.getTime();
    const otherEnd = otherStart + showing.durationMinutes * 60_000;
    return start < otherEnd && otherStart < end;
  });
}

async function createJourneyIfMissing(
  tx: Prisma.TransactionClient,
  showing: {
    id: string;
    buyerId: string;
    realtorId: string | null;
    listingId: string | null;
    addressLabel: string;
    neighbourhood: string;
    price: number;
    journey?: { id: string } | null;
  },
) {
  if (showing.journey || !showing.realtorId) return;
  try {
    await tx.purchaseJourney.create({
      data: {
        buyerId: showing.buyerId,
        realtorId: showing.realtorId,
        showingId: showing.id,
        listingId: showing.listingId,
        addressLabel: showing.addressLabel,
        neighbourhood: showing.neighbourhood,
        price: showing.price,
        commissionRatePercent: DEFAULT_BUY_SIDE_COMMISSION_PERCENT,
        tasks: {
          create: JOURNEY_TASKS.map((task, index) => ({
            phase: task.phase,
            title: task.title,
            detail: task.detail,
            advice: task.advice,
            sortOrder: index,
            status: "TODO",
          })),
        },
      },
    });
  } catch (error) {
    if (!isUniqueConflict(error)) throw error;
  }
}

export async function dispatchShowing(showingId: string) {
  const showing = await prisma.showing.findUnique({ where: { id: showingId } });
  if (!showing || showing.status === SHOWING_STATUS.CANCELLED || showing.status === SHOWING_STATUS.COMPLETED) {
    return;
  }

  const timeoutMinutes = await getOfferTimeoutMinutes();
  const now = new Date();
  const expiresAt = offerExpiry(now, timeoutMinutes);

  await prisma.$transaction(async (tx) => {
    const ranked = rankRealtors(
      {
        neighbourhood: showing.neighbourhood,
        startsAt: showing.startsAt,
        durationMinutes: showing.durationMinutes,
      },
      await loadCandidates(showingId, tx, {
        neighbourhood: showing.neighbourhood,
        startsAt: showing.startsAt,
        durationMinutes: showing.durationMinutes,
      }),
    );

    await tx.matchAttempt.deleteMany({ where: { showingId } });
    await releaseShowingSlots(showingId, tx);

    let assigned: (typeof ranked)[number] | null = null;
    for (const match of ranked) {
      const taken = await realtorSlotTaken(tx, match.id, showing.startsAt, showing.durationMinutes, showingId);
      if (taken) continue;
      try {
        await acquireShowingSlots(tx, match.id, showingId, showing.startsAt, showing.durationMinutes);
        assigned = match;
        break;
      } catch (error) {
        if (error instanceof SlotConflictError) continue;
        throw error;
      }
    }

    if (!assigned) {
      await tx.showing.update({
        where: { id: showingId },
        data: {
          status: SHOWING_STATUS.FALLBACK,
          realtorId: null,
          offerExpiresAt: null,
          matchNote: `No active licensed agent covers ${showing.neighbourhood} for this hour. The request is in the broker fallback queue.`,
        },
      });
      return;
    }

    await tx.matchAttempt.createMany({
      data: ranked.map((match) => ({
        showingId,
        realtorId: match.id,
        rank: match.rank,
        outcome: match.id === assigned.id ? ATTEMPT_OUTCOME.OFFERED : ATTEMPT_OUTCOME.QUEUED,
        offeredAt: match.id === assigned.id ? now : null,
        expiresAt: match.id === assigned.id ? expiresAt : null,
      })),
    });

    await tx.showing.update({
      where: { id: showingId },
      data: {
        status: SHOWING_STATUS.MATCHED,
        realtorId: assigned.id,
        offerExpiresAt: expiresAt,
        matchNote: `${assigned.name} is first in line with a ${assigned.rating.toFixed(1)} rating, ${assigned.activeLoad} open assignment${assigned.activeLoad === 1 ? "" : "s"}, and a free hour in ${showing.neighbourhood}. Offer expires in ${timeoutMinutes} minutes.`,
      },
    });
  });

  const updated = await prisma.showing.findUnique({ where: { id: showingId } });
  if (updated?.status === SHOWING_STATUS.FALLBACK) {
    await appendAudit({
      eventType: AUDIT_EVENT.DISPATCH_FALLBACK,
      entityType: "Showing",
      entityId: showingId,
      summary: `Showing ${showing.addressLabel} entered the broker fallback queue with no matched agent.`,
      payload: { neighbourhood: showing.neighbourhood },
    });
  } else if (updated?.realtorId) {
    await appendAudit({
      eventType: AUDIT_EVENT.DISPATCH_OFFER,
      entityType: "Showing",
      entityId: showingId,
      summary: `Showing ${showing.addressLabel} offered to the first matched agent.`,
      payload: { realtorId: updated.realtorId, expiresAt: updated.offerExpiresAt?.toISOString() ?? null, timeoutMinutes },
    });
  }
}

async function offerNextOrFallback(showingId: string, timedOutRealtorId: string, reason: "timeout" | "decline", note: string) {
  const showing = await prisma.showing.findUnique({
    where: { id: showingId },
    include: {
      attempts: { orderBy: { rank: "asc" }, include: { realtor: { include: { user: true } } } },
      buyer: true,
    },
  });
  if (!showing) return { ok: false as const, error: "Showing not found." };

  const timeoutMinutes = await getOfferTimeoutMinutes();
  const now = new Date();
  const expiresAt = offerExpiry(now, timeoutMinutes);
  const outcome = reason === "timeout" ? ATTEMPT_OUTCOME.TIMED_OUT : ATTEMPT_OUTCOME.DECLINED;

  const eligible = new Set(
    rankRealtors(
      {
        neighbourhood: showing.neighbourhood,
        startsAt: showing.startsAt,
        durationMinutes: showing.durationMinutes,
      },
      await loadCandidates(showingId, prisma, {
        neighbourhood: showing.neighbourhood,
        startsAt: showing.startsAt,
        durationMinutes: showing.durationMinutes,
      }),
    ).map((match) => match.id),
  );

  const escalation = nextEscalation(
    showing.attempts.map((attempt) => ({ realtorId: attempt.realtorId, rank: attempt.rank, outcome: attempt.outcome })),
    timedOutRealtorId,
  );

  let result: { status: string; realtorId: string | null } = { status: showing.status, realtorId: showing.realtorId };
  let aborted = false;

  await prisma.$transaction(async (tx) => {
    const claimed = await tx.showing.updateMany({
      where: { id: showingId, status: SHOWING_STATUS.MATCHED, realtorId: timedOutRealtorId },
      data: { offerExpiresAt: null },
    });
    if (claimed.count === 0) {
      aborted = true;
      return;
    }

    await tx.matchAttempt.updateMany({
      where: { showingId, realtorId: timedOutRealtorId, outcome: ATTEMPT_OUTCOME.OFFERED },
      data: { outcome, note },
    });
    await releaseShowingSlots(showingId, tx);

    const queued = showing.attempts.filter((attempt) => attempt.outcome === ATTEMPT_OUTCOME.QUEUED);
    for (const attempt of queued) {
      const stillFree =
        eligible.has(attempt.realtorId) &&
        !(await realtorSlotTaken(tx, attempt.realtorId, showing.startsAt, showing.durationMinutes, showingId));
      if (!stillFree) {
        await tx.matchAttempt.update({
          where: { id: attempt.id },
          data: { outcome: ATTEMPT_OUTCOME.SKIPPED, note: "No longer free for this visit." },
        });
        continue;
      }
      try {
        await acquireShowingSlots(tx, attempt.realtorId, showingId, showing.startsAt, showing.durationMinutes);
      } catch (error) {
        if (error instanceof SlotConflictError) {
          await tx.matchAttempt.update({
            where: { id: attempt.id },
            data: { outcome: ATTEMPT_OUTCOME.SKIPPED, note: "No longer free for this visit." },
          });
          continue;
        }
        throw error;
      }
      await tx.matchAttempt.update({
        where: { id: attempt.id },
        data: { outcome: ATTEMPT_OUTCOME.OFFERED, offeredAt: now, expiresAt },
      });
      await tx.showing.update({
        where: { id: showingId },
        data: {
          status: SHOWING_STATUS.MATCHED,
          realtorId: attempt.realtorId,
          offerExpiresAt: expiresAt,
          matchNote:
            reason === "timeout"
              ? `${attempt.realtor.user.name} is next in line after an offer timeout. They cover ${showing.neighbourhood} and are free for the visit.`
              : `${attempt.realtor.user.name} is next in line after a decline. They cover ${showing.neighbourhood} and are free for the visit.`,
        },
      });
      result = { status: SHOWING_STATUS.MATCHED, realtorId: attempt.realtorId };
      return;
    }

    await tx.showing.update({
      where: { id: showingId },
      data: {
        status: SHOWING_STATUS.FALLBACK,
        realtorId: null,
        offerExpiresAt: null,
        matchNote: "No remaining matched agent claimed this showing. It is in the broker fallback queue.",
      },
    });
    result = { status: SHOWING_STATUS.FALLBACK, realtorId: null };
  });

  if (aborted) {
    return { ok: false as const, error: "This offer is no longer waiting on an agent." };
  }

  if (result.status === SHOWING_STATUS.FALLBACK) {
    await appendAudit({
      eventType: AUDIT_EVENT.DISPATCH_FALLBACK,
      entityType: "Showing",
      entityId: showingId,
      summary: `Showing ${showing.addressLabel} moved to the broker fallback queue.`,
      payload: { reason, timedOutRealtorId, planned: escalation.action },
    });
  } else {
    await appendAudit({
      eventType: reason === "timeout" ? AUDIT_EVENT.DISPATCH_TIMEOUT : AUDIT_EVENT.DISPATCH_ESCALATION,
      entityType: "Showing",
      entityId: showingId,
      summary:
        reason === "timeout"
          ? `Offer for ${showing.addressLabel} timed out and escalated to the next agent.`
          : `Showing ${showing.addressLabel} escalated after a decline.`,
      payload: { reason, timedOutRealtorId, nextRealtorId: result.realtorId },
    });
    if (reason === "timeout") {
      await appendAudit({
        eventType: AUDIT_EVENT.DISPATCH_ESCALATION,
        entityType: "Showing",
        entityId: showingId,
        summary: `Showing ${showing.addressLabel} reassigned after timeout.`,
        payload: { nextRealtorId: result.realtorId },
      });
    }
  }

  return { ok: true as const, showing, result };
}

export async function declineAndAdvance(showingId: string, realtorProfileId: string, reason: string) {
  const showing = await prisma.showing.findUnique({ where: { id: showingId } });
  if (!showing || showing.status !== SHOWING_STATUS.MATCHED || showing.realtorId !== realtorProfileId) {
    return { ok: false as const, error: "This request is no longer waiting on you." };
  }
  return offerNextOrFallback(showingId, realtorProfileId, "decline", reason || "Declined");
}

export async function timeoutAndEscalate(showingId: string, options?: { force?: boolean; now?: Date }) {
  const showing = await prisma.showing.findUnique({ where: { id: showingId } });
  if (!showing || showing.status !== SHOWING_STATUS.MATCHED || !showing.realtorId) {
    return { ok: false as const, error: "This offer is not waiting on an agent." };
  }
  const now = options?.now ?? new Date();
  if (!options?.force && !isOfferExpired(showing.offerExpiresAt, now)) {
    return { ok: false as const, error: "This offer has not expired yet." };
  }
  return offerNextOrFallback(showingId, showing.realtorId, "timeout", "Offer window expired.");
}

export async function processExpiredOffers(now: Date = new Date()) {
  const expired = await prisma.showing.findMany({
    where: {
      status: SHOWING_STATUS.MATCHED,
      offerExpiresAt: { lte: now },
    },
    select: { id: true },
    take: 100,
    orderBy: { offerExpiresAt: "asc" },
  });
  const results = [];
  for (const showing of expired) {
    results.push(await timeoutAndEscalate(showing.id, { now }));
  }
  return results;
}

export async function acceptShowing(showingId: string, realtorProfileId: string, now: Date = new Date()) {
  const showing = await prisma.showing.findUnique({
    where: { id: showingId },
    include: { journey: true, attempts: true },
  });
  if (!showing || showing.status !== SHOWING_STATUS.MATCHED || showing.realtorId !== realtorProfileId) {
    return { ok: false as const, error: "This request is no longer waiting on you." };
  }
  if (isOfferExpired(showing.offerExpiresAt, now)) {
    return { ok: false as const, error: "This offer window has already expired." };
  }

  let accepted = false;
  try {
    await prisma.$transaction(async (tx) => {
      const moved = await tx.showing.updateMany({
        where: {
          id: showingId,
          status: SHOWING_STATUS.MATCHED,
          realtorId: realtorProfileId,
          OR: [{ offerExpiresAt: null }, { offerExpiresAt: { gt: now } }],
        },
        data: {
          status: SHOWING_STATUS.CLAIMED,
          offerExpiresAt: null,
          matchNote: showing.matchNote,
        },
      });
      if (moved.count === 0) {
        return;
      }
      if (await realtorSlotTaken(tx, realtorProfileId, showing.startsAt, showing.durationMinutes, showingId)) {
        throw new SlotConflictError("That hour is no longer free.");
      }
      await acquireShowingSlots(tx, realtorProfileId, showingId, showing.startsAt, showing.durationMinutes);
      await tx.matchAttempt.updateMany({
        where: { showingId, outcome: ATTEMPT_OUTCOME.OFFERED },
        data: { outcome: ATTEMPT_OUTCOME.ACCEPTED },
      });
      await tx.matchAttempt.updateMany({
        where: { showingId, outcome: ATTEMPT_OUTCOME.QUEUED },
        data: { outcome: ATTEMPT_OUTCOME.SKIPPED, note: "Another agent claimed the showing." },
      });
      await createJourneyIfMissing(tx, { ...showing, realtorId: realtorProfileId });
      accepted = true;
    });
  } catch (error) {
    if (error instanceof SlotConflictError) {
      return { ok: false as const, error: error.message };
    }
    if (isUniqueConflict(error)) {
      return { ok: false as const, error: "This showing was already claimed." };
    }
    throw error;
  }

  if (!accepted) {
    return { ok: false as const, error: "This request is no longer waiting on you." };
  }

  await appendAudit({
    actorId: undefined,
    eventType: AUDIT_EVENT.DISPATCH_CLAIM,
    entityType: "Showing",
    entityId: showingId,
    summary: `Showing ${showing.addressLabel} claimed by the offered agent.`,
    payload: { realtorId: realtorProfileId },
  });

  return { ok: true as const };
}

export async function claimOpenShowing(input: {
  showingId: string;
  realtorId: string;
  realtorName: string;
  note: string;
  allowedStatuses?: string[];
}) {
  const allowed = input.allowedStatuses ?? [SHOWING_STATUS.FALLBACK, SHOWING_STATUS.UNMATCHED];
  try {
    const result = await prisma.$transaction(async (tx) => {
      const showing = await tx.showing.findUnique({
        where: { id: input.showingId },
        include: { journey: true },
      });
      if (!showing || !allowed.includes(showing.status)) {
        return { ok: false as const, error: "That request is no longer open to claim." };
      }
      if (await realtorSlotTaken(tx, input.realtorId, showing.startsAt, showing.durationMinutes, showing.id)) {
        return { ok: false as const, error: "You already have a showing in that hour." };
      }

      const moved = await tx.showing.updateMany({
        where: { id: input.showingId, status: { in: allowed } },
        data: {
          status: SHOWING_STATUS.CLAIMED,
          realtorId: input.realtorId,
          offerExpiresAt: null,
          matchNote: input.note,
        },
      });
      if (moved.count === 0) {
        return { ok: false as const, error: "That request was already claimed." };
      }

      await acquireShowingSlots(tx, input.realtorId, showing.id, showing.startsAt, showing.durationMinutes);
      await createJourneyIfMissing(tx, { ...showing, realtorId: input.realtorId });
      return { ok: true as const, showing };
    });
    return result;
  } catch (error) {
    if (error instanceof SlotConflictError) {
      return { ok: false as const, error: "That request was already claimed." };
    }
    if (isUniqueConflict(error)) {
      return { ok: false as const, error: "That request was already claimed." };
    }
    throw error;
  }
}

export async function confirmShowingSlot(input: {
  showingId: string;
  realtorId: string;
  startsAt: Date;
  matchNote: string;
}) {
  try {
    return await prisma.$transaction(async (tx) => {
      const showing = await tx.showing.findUnique({ where: { id: input.showingId } });
      if (!showing || showing.realtorId !== input.realtorId) {
        return { ok: false as const, error: "This showing is not assigned to you." };
      }
      if (await realtorSlotTaken(tx, input.realtorId, input.startsAt, showing.durationMinutes, showing.id)) {
        return { ok: false as const, error: "That hour overlaps another showing on your calendar." };
      }
      await acquireShowingSlots(tx, input.realtorId, showing.id, input.startsAt, showing.durationMinutes);
      await tx.showing.update({
        where: { id: showing.id },
        data: {
          startsAt: input.startsAt,
          status: SHOWING_STATUS.CONFIRMED,
          confirmedAt: new Date(),
          matchNote: input.matchNote,
        },
      });
      return { ok: true as const };
    });
  } catch (error) {
    if (error instanceof SlotConflictError || isUniqueConflict(error)) {
      return { ok: false as const, error: "That hour overlaps another showing on your calendar." };
    }
    throw error;
  }
}
