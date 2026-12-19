import { prisma } from "@/lib/db";
import { ATTEMPT_OUTCOME, OPEN_SHOWING_STATUSES, SHOWING_STATUS } from "@/lib/domain";
import { JOURNEY_TASKS } from "@/lib/journey";
import { DEFAULT_BUY_SIDE_COMMISSION_PERCENT } from "@/lib/cashback";
import { rankRealtors, type MatchCandidate } from "@/lib/matching";
import { appendAudit, AUDIT_EVENT } from "@/lib/audit";
import { getOfferTimeoutMinutes } from "@/lib/settings";
import { isOfferExpired, nextEscalation, offerExpiry } from "@/lib/timeouts";

const HOLD_GRACE_MS = 2 * 60 * 60 * 1000;

export async function loadCandidates(excludeShowingId?: string): Promise<MatchCandidate[]> {
  const profiles = await prisma.realtorProfile.findMany({
    include: {
      user: true,
      areas: true,
      windows: true,
      showings: {
        where: {
          status: { in: [...OPEN_SHOWING_STATUSES] },
          startsAt: { gte: new Date(Date.now() - HOLD_GRACE_MS) },
          ...(excludeShowingId ? { id: { not: excludeShowingId } } : {}),
        },
      },
    },
  });

  return profiles.map((profile) => ({
    id: profile.id,
    name: profile.user.name,
    rating: profile.rating,
    reviewCount: profile.reviewCount,
    active: profile.active,
    licensed: profile.licenceNumber.trim().length > 0,
    serviceAreas: profile.areas.map((area) => area.neighbourhood),
    availability: profile.windows.map((window) => ({
      dayOfWeek: window.dayOfWeek,
      startMinutes: window.startMinutes,
      endMinutes: window.endMinutes,
    })),
    busy: profile.showings.map((showing) => ({
      startsAt: showing.startsAt,
      durationMinutes: showing.durationMinutes,
    })),
    activeLoad: profile.showings.length,
  }));
}

export async function dispatchShowing(showingId: string) {
  const showing = await prisma.showing.findUnique({ where: { id: showingId } });
  if (!showing || showing.status === SHOWING_STATUS.CANCELLED || showing.status === SHOWING_STATUS.COMPLETED) {
    return;
  }

  const timeoutMinutes = await getOfferTimeoutMinutes();
  const now = new Date();
  const expiresAt = offerExpiry(now, timeoutMinutes);

  const ranked = rankRealtors(
    {
      neighbourhood: showing.neighbourhood,
      startsAt: showing.startsAt,
      durationMinutes: showing.durationMinutes,
    },
    await loadCandidates(showingId),
  );

  await prisma.$transaction(async (tx) => {
    await tx.matchAttempt.deleteMany({ where: { showingId } });
    if (ranked.length === 0) {
      await tx.showing.update({
        where: { id: showingId },
        data: {
          status: SHOWING_STATUS.FALLBACK,
          realtorId: null,
          offerExpiresAt: null,
          matchNote: `No active licensed realtor covers ${showing.neighbourhood} for this hour. The request is in the broker fallback queue.`,
        },
      });
      return;
    }

    await tx.matchAttempt.createMany({
      data: ranked.map((match) => ({
        showingId,
        realtorId: match.id,
        rank: match.rank,
        outcome: match.rank === 1 ? ATTEMPT_OUTCOME.OFFERED : ATTEMPT_OUTCOME.QUEUED,
        offeredAt: match.rank === 1 ? now : null,
        expiresAt: match.rank === 1 ? expiresAt : null,
      })),
    });

    const top = ranked[0];
    await tx.showing.update({
      where: { id: showingId },
      data: {
        status: SHOWING_STATUS.MATCHED,
        realtorId: top.id,
        offerExpiresAt: expiresAt,
        matchNote: `${top.name} is first in line with a ${top.rating.toFixed(1)} rating, ${top.activeLoad} open assignment${top.activeLoad === 1 ? "" : "s"}, and a free hour in ${showing.neighbourhood}. Offer expires in ${timeoutMinutes} minutes.`,
      },
    });
  });

  const updated = await prisma.showing.findUnique({ where: { id: showingId } });
  if (updated?.status === SHOWING_STATUS.FALLBACK) {
    await appendAudit({
      eventType: AUDIT_EVENT.DISPATCH_FALLBACK,
      entityType: "Showing",
      entityId: showingId,
      summary: `Showing ${showing.addressLabel} entered the broker fallback queue with no matched realtor.`,
      payload: { neighbourhood: showing.neighbourhood },
    });
  } else if (updated?.realtorId) {
    await appendAudit({
      eventType: AUDIT_EVENT.DISPATCH_OFFER,
      entityType: "Showing",
      entityId: showingId,
      summary: `Showing ${showing.addressLabel} offered to the first matched realtor.`,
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
      await loadCandidates(showingId),
    ).map((match) => match.id),
  );

  const escalation = nextEscalation(
    showing.attempts.map((attempt) => ({ realtorId: attempt.realtorId, rank: attempt.rank, outcome: attempt.outcome })),
    timedOutRealtorId,
  );

  let result: { status: string; realtorId: string | null } = { status: showing.status, realtorId: showing.realtorId };

  await prisma.$transaction(async (tx) => {
    await tx.matchAttempt.updateMany({
      where: { showingId, realtorId: timedOutRealtorId, outcome: ATTEMPT_OUTCOME.OFFERED },
      data: { outcome, note },
    });

    const queued = showing.attempts.filter((attempt) => attempt.outcome === ATTEMPT_OUTCOME.QUEUED);
    for (const attempt of queued) {
      if (!eligible.has(attempt.realtorId)) {
        await tx.matchAttempt.update({
          where: { id: attempt.id },
          data: { outcome: ATTEMPT_OUTCOME.SKIPPED, note: "No longer free for this visit." },
        });
        continue;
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
        matchNote: "No remaining matched realtor claimed this showing. It is in the broker fallback queue.",
      },
    });
    result = { status: SHOWING_STATUS.FALLBACK, realtorId: null };
  });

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
          ? `Offer for ${showing.addressLabel} timed out and escalated to the next realtor.`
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
    return { ok: false as const, error: "This offer is not waiting on a realtor." };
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
  });
  const results = [];
  for (const showing of expired) {
    results.push(await timeoutAndEscalate(showing.id, { now }));
  }
  return results;
}

export async function acceptShowing(showingId: string, realtorProfileId: string) {
  const showing = await prisma.showing.findUnique({
    where: { id: showingId },
    include: { journey: true, attempts: true },
  });
  if (!showing || showing.status !== SHOWING_STATUS.MATCHED || showing.realtorId !== realtorProfileId) {
    return { ok: false as const, error: "This request is no longer waiting on you." };
  }

  await prisma.$transaction(async (tx) => {
    await tx.showing.update({
      where: { id: showingId },
      data: {
        status: SHOWING_STATUS.CLAIMED,
        offerExpiresAt: null,
        matchNote: showing.matchNote,
      },
    });
    await tx.matchAttempt.updateMany({
      where: { showingId, outcome: ATTEMPT_OUTCOME.OFFERED },
      data: { outcome: ATTEMPT_OUTCOME.ACCEPTED },
    });
    await tx.matchAttempt.updateMany({
      where: { showingId, outcome: ATTEMPT_OUTCOME.QUEUED },
      data: { outcome: ATTEMPT_OUTCOME.SKIPPED, note: "Another realtor claimed the showing." },
    });

    if (!showing.journey) {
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
    }
  });

  await appendAudit({
    actorId: undefined,
    eventType: AUDIT_EVENT.DISPATCH_CLAIM,
    entityType: "Showing",
    entityId: showingId,
    summary: `Showing ${showing.addressLabel} claimed by the offered realtor.`,
    payload: { realtorId: realtorProfileId },
  });

  return { ok: true as const };
}
