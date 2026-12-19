import { describe, expect, it } from "vitest";
import { describeCriteria, detectAlertHits, listingMatchesCriteria, parseSavedSearchCriteria } from "./alerts";
import type { ListingSummary } from "./listings/types";

const listing: ListingSummary = {
  id: "l1",
  slug: "south-end-harbourview",
  address: "88 Fictional Harbourview",
  neighbourhood: "South End",
  city: "Halifax",
  province: "NS",
  postalCode: "X0X 1A2",
  municipality: "Halifax Regional Municipality",
  price: 1_245_000,
  beds: 4,
  baths: 3,
  sqft: 2800,
  lotSqft: 5400,
  propertyType: "Detached",
  yearBuilt: 1924,
  fakeMlsNumber: "SAMPLE-1",
  featured: true,
  status: "ACTIVE",
  lat: 44.63,
  lng: -63.57,
  taxesAnnual: 10000,
  assessmentValue: 1_000_000,
  daysOnMarket: 6,
  listedAt: "2026-12-01T00:00:00.000Z",
  sellerBrokerage: "Keller Williams Select Realty",
  condoFees: null,
  photos: [],
};

describe("saved searches", () => {
  it("matches community, price, beds, baths, and property type", () => {
    const criteria = parseSavedSearchCriteria({
      city: "Halifax",
      neighbourhood: "South End",
      maxPrice: 1_500_000,
      minBeds: 3,
      minBaths: 2,
      propertyType: "Detached",
    });
    expect(listingMatchesCriteria(listing, criteria)).toBe(true);
    expect(listingMatchesCriteria(listing, { ...criteria, maxPrice: 900_000 })).toBe(false);
    expect(describeCriteria(criteria)).toMatch(/South End/);
  });

  it("flags a price drop against a previous snapshot", () => {
    const hits = detectAlertHits([listing], { city: "Halifax" }, { l1: 1_300_000 });
    expect(hits[0]?.kind).toBe("PRICE_DROP");
  });
});
