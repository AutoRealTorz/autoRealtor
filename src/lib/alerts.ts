import { applySearch } from "@/lib/listings/search";
import type { ListingSearchQuery, ListingSummary } from "@/lib/listings/types";

export const ALERT_FREQUENCIES = ["INSTANT", "DAILY", "WEEKLY"] as const;
export type AlertFrequency = (typeof ALERT_FREQUENCIES)[number];

export type SavedSearchCriteria = {
  city?: string;
  neighbourhood?: string;
  minPrice?: number;
  maxPrice?: number;
  minBeds?: number;
  minBaths?: number;
  propertyType?: string;
  q?: string;
};

export function isAlertFrequency(value: string): value is AlertFrequency {
  return (ALERT_FREQUENCIES as readonly string[]).includes(value);
}

export function parseSavedSearchCriteria(raw: unknown): SavedSearchCriteria {
  if (!raw || typeof raw !== "object") return {};
  const input = raw as Record<string, unknown>;
  const criteria: SavedSearchCriteria = {};
  if (typeof input.city === "string" && input.city.trim()) criteria.city = input.city.trim();
  if (typeof input.neighbourhood === "string" && input.neighbourhood.trim()) criteria.neighbourhood = input.neighbourhood.trim();
  if (typeof input.propertyType === "string" && input.propertyType.trim()) criteria.propertyType = input.propertyType.trim();
  if (typeof input.q === "string" && input.q.trim()) criteria.q = input.q.trim();
  criteria.minPrice = optionalNumber(input.minPrice);
  criteria.maxPrice = optionalNumber(input.maxPrice);
  criteria.minBeds = optionalNumber(input.minBeds);
  criteria.minBaths = optionalNumber(input.minBaths);
  return criteria;
}

export function criteriaFromForm(form: {
  city?: string;
  neighbourhood?: string;
  minPrice?: string;
  maxPrice?: string;
  minBeds?: string;
  minBaths?: string;
  propertyType?: string;
  q?: string;
}): SavedSearchCriteria {
  return parseSavedSearchCriteria({
    city: form.city,
    neighbourhood: form.neighbourhood,
    propertyType: form.propertyType,
    q: form.q,
    minPrice: form.minPrice,
    maxPrice: form.maxPrice,
    minBeds: form.minBeds,
    minBaths: form.minBaths,
  });
}

export function listingMatchesCriteria(listing: ListingSummary, criteria: SavedSearchCriteria): boolean {
  const query: ListingSearchQuery = {
    ...criteria,
    status: "ACTIVE",
  };
  return applySearch([listing], query).total === 1;
}

export function matchingListings(listings: ListingSummary[], criteria: SavedSearchCriteria): ListingSummary[] {
  return applySearch(listings, { ...criteria, status: "ACTIVE", sort: "newest" }).listings;
}

export function describeCriteria(criteria: SavedSearchCriteria): string {
  const parts: string[] = [];
  if (criteria.city) parts.push(criteria.city);
  if (criteria.neighbourhood) parts.push(criteria.neighbourhood);
  if (criteria.minPrice !== undefined || criteria.maxPrice !== undefined) {
    const min = criteria.minPrice !== undefined ? `$${criteria.minPrice.toLocaleString("en-CA")}` : "any";
    const max = criteria.maxPrice !== undefined ? `$${criteria.maxPrice.toLocaleString("en-CA")}` : "any";
    parts.push(`${min}–${max}`);
  }
  if (criteria.minBeds !== undefined) parts.push(`${criteria.minBeds}+ beds`);
  if (criteria.minBaths !== undefined) parts.push(`${criteria.minBaths}+ baths`);
  if (criteria.propertyType) parts.push(criteria.propertyType);
  if (criteria.q) parts.push(`“${criteria.q}”`);
  return parts.length > 0 ? parts.join(" · ") : "All active sample homes";
}

export function detectAlertHits(
  listings: ListingSummary[],
  criteria: SavedSearchCriteria,
  previousPrices: Record<string, number> = {},
): { listing: ListingSummary; kind: "NEW_LISTING" | "PRICE_DROP"; summary: string }[] {
  const matches = matchingListings(listings, criteria);
  const hits: { listing: ListingSummary; kind: "NEW_LISTING" | "PRICE_DROP"; summary: string }[] = [];
  for (const listing of matches) {
    const previous = previousPrices[listing.id];
    if (previous !== undefined && listing.price < previous) {
      hits.push({
        listing,
        kind: "PRICE_DROP",
        summary: `${listing.address} dropped from $${previous.toLocaleString("en-CA")} to $${listing.price.toLocaleString("en-CA")}.`,
      });
    } else {
      hits.push({
        listing,
        kind: "NEW_LISTING",
        summary: `${listing.address} matches this saved search at $${listing.price.toLocaleString("en-CA")}.`,
      });
    }
  }
  return hits;
}

function optionalNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}
