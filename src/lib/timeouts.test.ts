import { describe, expect, it } from "vitest";
import { isOfferExpired, nextEscalation, offerExpiry, parseTimeoutMinutes } from "./timeouts";

describe("dispatch timeouts", () => {
  it("defaults invalid timeout settings to 15 minutes", () => {
    expect(parseTimeoutMinutes("nope")).toBe(15);
    expect(parseTimeoutMinutes(20)).toBe(20);
  });

  it("expires an offer after the configured window", () => {
    const start = new Date("2026-12-19T15:00:00.000Z");
    const expires = offerExpiry(start, 15);
    expect(isOfferExpired(expires, new Date("2026-12-19T15:14:00.000Z"))).toBe(false);
    expect(isOfferExpired(expires, new Date("2026-12-19T15:15:00.000Z"))).toBe(true);
  });

  it("escalates to the next queued realtor, then falls back", () => {
    expect(
      nextEscalation(
        [
          { realtorId: "milan", rank: 1, outcome: "OFFERED" },
          { realtorId: "camille", rank: 2, outcome: "QUEUED" },
        ],
        "milan",
      ),
    ).toEqual({ action: "escalate", nextRealtorId: "camille", timedOutRealtorId: "milan" });

    expect(nextEscalation([{ realtorId: "milan", rank: 1, outcome: "OFFERED" }], "milan")).toEqual({
      action: "fallback",
      timedOutRealtorId: "milan",
    });
  });
});
