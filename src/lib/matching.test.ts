import { describe, expect, it } from "vitest";
import { rankRealtors, selectTopMatch, type MatchCandidate } from "./matching";
import { zonedDateTimeToUtc } from "./time";

const TUESDAY_11 = zonedDateTimeToUtc("2026-01-13", "11:00");

function realtor(overrides: Partial<MatchCandidate> = {}): MatchCandidate {
  return {
    id: "milan",
    name: "Milan Gonda",
    rating: 4.9,
    reviewCount: 128,
    active: true,
    licensed: true,
    serviceAreas: ["South End"],
    availability: [{ dayOfWeek: 2, startMinutes: 9 * 60, endMinutes: 18 * 60 }],
    busy: [],
    activeLoad: 0,
    ...overrides,
  };
}

describe("rankRealtors", () => {
  const request = { neighbourhood: "South End", startsAt: TUESDAY_11, durationMinutes: 60 };

  it("picks the highest rating when both realtors cover the area and the hour", () => {
    const ranked = rankRealtors(request, [
      realtor({ id: "camille", name: "Camille Boudreau", rating: 4.7, reviewCount: 86 }),
      realtor(),
    ]);
    expect(ranked.map((match) => match.name)).toEqual(["Milan Gonda", "Camille Boudreau"]);
    expect(ranked[0]?.rank).toBe(1);
    expect(ranked[1]?.rank).toBe(2);
    expect(selectTopMatch(ranked)?.id).toBe("milan");
    expect(ranked[0]?.reasons).toContain("Covers South End");
    expect(ranked[0]?.reasons).toContain("Rating 4.9");
    expect(ranked[0]?.reasons).toContain("Free for the whole visit");
  });

  it("drops a realtor who does not serve the neighbourhood", () => {
    const ranked = rankRealtors(request, [
      realtor({ id: "priya", name: "Priya Sandhu", serviceAreas: ["Bedford"], rating: 5 }),
      realtor({ rating: 4.2 }),
    ]);
    expect(ranked.map((match) => match.id)).toEqual(["milan"]);
  });

  it("matches a neighbourhood regardless of case and extra spaces", () => {
    const ranked = rankRealtors(
      { ...request, neighbourhood: "  south   end " },
      [realtor({ serviceAreas: ["South End"] })],
    );
    expect(ranked).toHaveLength(1);
    expect(ranked[0]?.reasons[0]).toBe("Covers south   end");
  });

  it("drops a realtor whose weekly hours do not cover the whole visit", () => {
    const early = rankRealtors(request, [
      realtor({ availability: [{ dayOfWeek: 2, startMinutes: 12 * 60, endMinutes: 18 * 60 }] }),
    ]);
    expect(early).toEqual([]);

    const tooLate = rankRealtors(
      { ...request, startsAt: zonedDateTimeToUtc("2026-01-13", "16:30") },
      [realtor({ availability: [{ dayOfWeek: 2, startMinutes: 9 * 60, endMinutes: 17 * 60 }] })],
    );
    expect(tooLate).toEqual([]);
  });

  it("drops a realtor who is already offered or booked through that hour", () => {
    const overlapping = rankRealtors(request, [
      realtor({
        busy: [{ startsAt: zonedDateTimeToUtc("2026-01-13", "11:30"), durationMinutes: 60 }],
      }),
    ]);
    expect(overlapping).toEqual([]);
  });

  it("allows a visit that starts when the previous one ends", () => {
    const backToBack = rankRealtors(request, [
      realtor({
        busy: [{ startsAt: zonedDateTimeToUtc("2026-01-13", "10:00"), durationMinutes: 60 }],
      }),
    ]);
    expect(backToBack).toHaveLength(1);
  });

  it("ignores inactive and unlicensed realtors", () => {
    const ranked = rankRealtors(request, [
      realtor({ id: "off", active: false, rating: 5 }),
      realtor({ id: "unlicensed", licensed: false, rating: 5 }),
    ]);
    expect(ranked).toEqual([]);
  });

  it("breaks a rating tie with the lighter open workload, then reviews, then id", () => {
    const sameRating = rankRealtors(request, [
      realtor({ id: "busy", name: "Busy", rating: 4.8, activeLoad: 3, reviewCount: 200 }),
      realtor({ id: "free", name: "Free", rating: 4.8, activeLoad: 1, reviewCount: 10 }),
    ]);
    expect(sameRating.map((match) => match.id)).toEqual(["free", "busy"]);

    const sameLoad = rankRealtors(request, [
      realtor({ id: "fewer", name: "Fewer", rating: 4.8, activeLoad: 1, reviewCount: 12 }),
      realtor({ id: "more", name: "More", rating: 4.8, activeLoad: 1, reviewCount: 40 }),
    ]);
    expect(sameLoad.map((match) => match.id)).toEqual(["more", "fewer"]);

    const sameReviews = rankRealtors(request, [
      realtor({ id: "b", name: "B", rating: 4.8, activeLoad: 1, reviewCount: 10 }),
      realtor({ id: "a", name: "A", rating: 4.8, activeLoad: 1, reviewCount: 10 }),
    ]);
    expect(sameReviews.map((match) => match.id)).toEqual(["a", "b"]);
  });

  it("returns nobody for a blank area, a midnight-crossing visit, or a bad date", () => {
    expect(rankRealtors({ ...request, neighbourhood: "   " }, [realtor()])).toEqual([]);
    expect(
      rankRealtors({ ...request, startsAt: zonedDateTimeToUtc("2026-01-13", "23:30") }, [realtor()]),
    ).toEqual([]);
    expect(rankRealtors({ ...request, durationMinutes: 0 }, [realtor()])).toEqual([]);
  });

  it("still matches a summer Tuesday, when Halifax is on daylight time", () => {
    const summer = rankRealtors(
      { neighbourhood: "South End", startsAt: zonedDateTimeToUtc("2026-07-14", "11:00"), durationMinutes: 60 },
      [realtor()],
    );
    expect(summer).toHaveLength(1);
  });
});
