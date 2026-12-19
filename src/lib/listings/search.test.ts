import { describe, expect, it } from "vitest";
import { SAMPLE_LISTINGS } from "./sample-feed";
import { applySearch, filterListings, sortListings } from "./search";

const listings = SAMPLE_LISTINGS.map((listing) => ({
  ...listing,
  listedAt: listing.listedAt,
}));

describe("listing search", () => {
  it("filters by community, beds, and active status", () => {
    const result = filterListings(listings, { city: "Sackville", minBeds: 3, status: "ACTIVE" });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((listing) => listing.city === "Sackville" && listing.beds >= 3 && listing.status === "ACTIVE")).toBe(true);
  });

  it("matches an address or sample MLS number", () => {
    expect(filterListings(listings, { q: "Harbourview" })).toHaveLength(1);
    expect(filterListings(listings, { q: "SAMPLE-HX-1001" })[0]?.slug).toBe("schmidtville-birch-gold");
  });

  it("sorts by price ascending", () => {
    const sorted = sortListings(listings, "price-asc");
    expect(sorted[0]?.price).toBeLessThanOrEqual(sorted[1]?.price ?? 0);
  });

  it("caps results at 500", () => {
    const many = Array.from({ length: 520 }, (_, index) => ({ ...listings[0], id: `x-${index}`, slug: `x-${index}` }));
    const result = applySearch(many, {});
    expect(result.truncated).toBe(true);
    expect(result.listings).toHaveLength(500);
    expect(result.total).toBe(520);
  });
});
