import { normalizeNeighbourhood } from "./neighbourhoods";
import { HALIFAX, zonedParts } from "./time";

export const SHOWING_DURATION_MINUTES = 60;

export type WeeklyWindow = {
  dayOfWeek: number;
  startMinutes: number;
  endMinutes: number;
};

export type BusyInterval = {
  startsAt: Date;
  durationMinutes: number;
};

export type MatchCandidate = {
  id: string;
  name: string;
  rating: number;
  reviewCount: number;
  active: boolean;
  licensed: boolean;
  serviceAreas: string[];
  availability: WeeklyWindow[];
  busy: BusyInterval[];
  activeLoad: number;
};

export type MatchRequest = {
  neighbourhood: string;
  startsAt: Date;
  durationMinutes: number;
};

export type RankedRealtor = {
  id: string;
  name: string;
  rating: number;
  reviewCount: number;
  activeLoad: number;
  rank: number;
  reasons: string[];
};

/**
 * Dispatch order for a showing:
 * 1. Active, licensed, and serving that neighbourhood.
 * 2. Weekly hours cover the whole visit, with no overlapping offered or accepted visit.
 * 3. Highest rating, then fewest open assignments, then more reviews, then id.
 */
export function rankRealtors(
  request: MatchRequest,
  candidates: MatchCandidate[],
  timeZone: string = HALIFAX,
): RankedRealtor[] {
  if (!request.neighbourhood.trim() || request.durationMinutes <= 0 || Number.isNaN(request.startsAt.getTime())) {
    return [];
  }

  const area = normalizeNeighbourhood(request.neighbourhood);
  const start = zonedParts(request.startsAt, timeZone);
  const endMinutes = start.minutes + request.durationMinutes;

  const eligible = candidates.filter((candidate) => {
    if (!candidate.active || !candidate.licensed) return false;
    if (!Number.isFinite(candidate.rating) || candidate.rating < 0) return false;
    if (!candidate.serviceAreas.some((serviceArea) => normalizeNeighbourhood(serviceArea) === area)) return false;
    if (endMinutes > 24 * 60) return false;
    const covered = candidate.availability.some(
      (window) =>
        window.dayOfWeek === start.dayOfWeek &&
        window.startMinutes <= start.minutes &&
        window.endMinutes >= endMinutes,
    );
    if (!covered) return false;
    if (overlapsBusy(candidate.busy, request.startsAt, request.durationMinutes)) return false;
    return true;
  });

  eligible.sort((a, b) => {
    if (a.rating !== b.rating) return b.rating - a.rating;
    if (a.activeLoad !== b.activeLoad) return a.activeLoad - b.activeLoad;
    if (a.reviewCount !== b.reviewCount) return b.reviewCount - a.reviewCount;
    return a.id.localeCompare(b.id);
  });

  return eligible.map((candidate, index) => ({
    id: candidate.id,
    name: candidate.name,
    rating: candidate.rating,
    reviewCount: candidate.reviewCount,
    activeLoad: candidate.activeLoad,
    rank: index + 1,
    reasons: [
      `Covers ${request.neighbourhood.trim()}`,
      "Free for the whole visit",
      `Rating ${candidate.rating.toFixed(1)}`,
      `${candidate.activeLoad} open ${candidate.activeLoad === 1 ? "assignment" : "assignments"}`,
    ],
  }));
}

export function selectTopMatch(ranked: RankedRealtor[]): RankedRealtor | null {
  return ranked[0] ?? null;
}

function overlapsBusy(busy: BusyInterval[], startsAt: Date, durationMinutes: number): boolean {
  const start = startsAt.getTime();
  const end = start + durationMinutes * 60_000;
  return busy.some((interval) => {
    const intervalStart = interval.startsAt.getTime();
    const intervalEnd = intervalStart + interval.durationMinutes * 60_000;
    return start < intervalEnd && intervalStart < end;
  });
}
