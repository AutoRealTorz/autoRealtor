import { describe, expect, it } from "vitest";
import { buildShowingIcs, formatIcsUtc, showingCalendarDescription } from "./ics";

describe("showing calendar files", () => {
  it("emits a VEVENT with UTC stamps, location, and ShowingTime notes", () => {
    const startsAt = new Date("2026-12-22T15:00:00.000Z");
    const ics = buildShowingIcs({
      uid: "showing-1@demo.autorealtor.test",
      startsAt,
      durationMinutes: 60,
      summary: "Showing: 88 Fictional Harbourview, South End",
      location: "88 Fictional Harbourview, South End",
      description: showingCalendarDescription({
        mlsNumber: "SAMPLE-1",
        address: "88 Fictional Harbourview, South End",
        buyerWindow: "Tuesday",
        brokerage: "Keller Williams Select Realty",
        realtorName: "Milan Gonda",
      }),
    });
    expect(ics).toMatch(/BEGIN:VCALENDAR/);
    expect(ics).toMatch(/BEGIN:VEVENT/);
    expect(ics).toMatch(new RegExp(`DTSTART:${formatIcsUtc(startsAt)}`));
    expect(ics).toMatch(/DTEND:20261222T160000Z/);
    expect(ics).toMatch(/MLS#: SAMPLE-1/);
    expect(ics).toMatch(/ShowingTime/);
    expect(ics.endsWith("\r\n")).toBe(true);
  });
});
