import { prisma } from "@/lib/db";
import { ATTEMPT_OUTCOME, OPEN_SHOWING_STATUSES, SHOWING_STATUS } from "@/lib/domain";
import { JOURNEY_TASKS } from "@/lib/journey";
import { DEFAULT_BUY_SIDE_COMMISSION_PERCENT } from "@/lib/cashback";
import { rankRealtors, type MatchCandidate } from "@/lib/matching";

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
          status: SHOWING_STATUS.UNMATCHED,
          realtorId: null,
          matchNote: `No active licensed realtor covers ${showing.neighbourhood} for this hour.`,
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
      })),
    });

    const top = ranked[0];
    await tx.showing.update({
      where: { id: showingId },
      data: {
        status: SHOWING_STATUS.MATCHED,
        realtorId: top.id,
        matchNote: `${top.name} is first in line with a ${top.rating.toFixed(1)} rating, ${top.activeLoad} open assignment${top.activeLoad === 1 ? "" : "s"}, and a free hour in ${showing.neighbourhood}.`,
      },
    });
  });
}

export async function declineAndAdvance(showingId: string, realtorProfileId: string, reason: string) {
  const showing = await prisma.showing.findUnique({
    where: { id: showingId },
    include: {
      attempts: { orderBy: { rank: "asc" }, include: { realtor: { include: { user: true } } } },
    },
  });
  if (!showing || showing.status !== SHOWING_STATUS.MATCHED || showing.realtorId !== realtorProfileId) {
    return { ok: false as const, error: "This request is no longer waiting on you." };
  }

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

  await prisma.$transaction(async (tx) => {
    await tx.matchAttempt.updateMany({
      where: { showingId, realtorId: realtorProfileId, outcome: ATTEMPT_OUTCOME.OFFERED },
      data: { outcome: ATTEMPT_OUTCOME.DECLINED, note: reason || "Declined" },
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
        data: { outcome: ATTEMPT_OUTCOME.OFFERED },
      });
      await tx.showing.update({
        where: { id: showingId },
        data: {
          status: SHOWING_STATUS.MATCHED,
          realtorId: attempt.realtorId,
          matchNote: `${attempt.realtor.user.name} is next in line after a decline. They cover ${showing.neighbourhood} and are free for the visit.`,
        },
      });
      return;
    }

    await tx.showing.update({
      where: { id: showingId },
      data: {
        status: SHOWING_STATUS.UNMATCHED,
        realtorId: null,
        matchNote: "Every matched realtor declined, or nobody left is free for this hour.",
      },
    });
  });

  return { ok: true as const };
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
        status: SHOWING_STATUS.ACCEPTED,
        matchNote: showing.matchNote,
      },
    });
    await tx.matchAttempt.updateMany({
      where: { showingId, outcome: ATTEMPT_OUTCOME.OFFERED },
      data: { outcome: ATTEMPT_OUTCOME.ACCEPTED },
    });
    await tx.matchAttempt.updateMany({
      where: { showingId, outcome: ATTEMPT_OUTCOME.QUEUED },
      data: { outcome: ATTEMPT_OUTCOME.SKIPPED, note: "Another realtor accepted." },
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

  return { ok: true as const };
}
