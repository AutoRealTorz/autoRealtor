import { describe, expect, it } from "vitest";
import { formatHalifax, nextSharedShowingSlot, zonedDateTimeToUtc, zonedParts } from "./time";

describe("Halifax time", () => {
  it("converts a winter morning to Atlantic Standard Time", () => {
    const instant = zonedDateTimeToUtc("2026-01-13", "11:00");
    expect(instant.toISOString()).toBe("2026-01-13T15:00:00.000Z");
    expect(zonedParts(instant).dayOfWeek).toBe(2);
    expect(zonedParts(instant).minutes).toBe(11 * 60);
  });

  it("converts a summer morning to Atlantic Daylight Time", () => {
    const instant = zonedDateTimeToUtc("2026-07-14", "11:00");
    expect(instant.toISOString()).toBe("2026-07-14T14:00:00.000Z");
    expect(zonedParts(instant).dayOfWeek).toBe(2);
  });

  it("suggests the next Tuesday-to-Saturday at 11:00 that is still ahead", () => {
    const duringTuesdayMorning = nextSharedShowingSlot(new Date("2026-12-15T14:30:00.000Z"));
    expect(duringTuesdayMorning).toEqual({ date: "2026-12-15", time: "11:00" });

    const afterThatSlot = nextSharedShowingSlot(new Date("2026-12-15T16:00:00.000Z"));
    expect(afterThatSlot).toEqual({ date: "2026-12-16", time: "11:00" });

    const sundayEvening = nextSharedShowingSlot(new Date("2026-12-13T23:00:00.000Z"));
    expect(sundayEvening.date).toBe("2026-12-15");
  });

  it("rejects a calendar day that does not exist", () => {
    expect(() => zonedDateTimeToUtc("2026-02-31", "11:00")).toThrow(/not valid|does not exist|Could not place/);
  });

  it("formats a visit in Halifax", () => {
    const label = formatHalifax(zonedDateTimeToUtc("2026-01-13", "11:00"));
    expect(label).toMatch(/Tuesday/);
    expect(label).toMatch(/2026/);
    expect(label).toMatch(/11:00/);
  });
});
