import { describe, expect, it } from "vitest";
import { buildShowingIcs, escapeIcs, formatIcsUtc, showingCalendarDescription } from "./ics";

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

  it("escapes CR, LF, and control characters so injected lines cannot break out", () => {
    const ics = buildShowingIcs({
      uid: "showing-inject@demo.autorealtor.test",
      startsAt: new Date("2026-12-22T15:00:00.000Z"),
      durationMinutes: 60,
      summary: "Showing",
      location: "88 Harbourview\r\nATTENDEE:mailto:evil@example.com",
      description: "Line one\rBEGIN:VEVENT",
    });
    expect(escapeIcs("a\rb")).toBe("a\\nb");
    expect(ics).not.toMatch(/\nATTENDEE:/);
    expect(ics).not.toMatch(/\nBEGIN:VEVENT\n/);
    expect(ics).toMatch(/LOCATION:88 Harbourview\\nATTENDEE:mailto:evil@example.com/);
  });
});
