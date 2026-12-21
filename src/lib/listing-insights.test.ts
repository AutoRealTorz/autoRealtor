import { describe, expect, it } from "vitest";
import { listingInsights, priceDropInsight, pricePerSqft, priceTimeline } from "./listing-insights";

describe("listing insights", () => {
  it("computes price per square foot", () => {
    expect(pricePerSqft(500_000, 2000)).toBe(250);
    expect(pricePerSqft(500_000, 0)).toBeNull();
  });

  it("flags a new listing at 7 days on market or less", () => {
    expect(listingInsights({ price: 400_000, sqft: 1200, daysOnMarket: 3, status: "ACTIVE" }).isNewListing).toBe(true);
    expect(listingInsights({ price: 400_000, sqft: 1200, daysOnMarket: 8, status: "ACTIVE" }).isNewListing).toBe(false);
    expect(listingInsights({ price: 400_000, sqft: 1200, daysOnMarket: 2, status: "PENDING" }).isNewListing).toBe(false);
  });

  it("detects a price drop from listing history", () => {
    const drop = priceDropInsight(485_000, [
      { date: "2026-11-01", event: "Listed", price: 510_000 },
      { date: "2026-11-20", event: "Price adjusted", price: 485_000 },
    ]);
    expect(drop.dropped).toBe(true);
    expect(drop.amount).toBe(25_000);
    expect(drop.percent).toBe(4.9);
  });

  it("builds a chronological price timeline with deltas", () => {
    const timeline = priceTimeline(
      [
        { date: "2026-11-20", event: "Price adjusted", price: 485_000 },
        { date: "2026-11-01", event: "Listed", price: 510_000 },
      ],
      485_000,
    );
    expect(timeline[0]?.event).toBe("Listed");
    expect(timeline[1]?.delta).toBe(-25_000);
  });
});
