import {
  SEARCH_RESULT_CAP,
  SORT_OPTIONS,
  type ListingSearchQuery,
  type ListingSummary,
  type SortOption,
} from "./types";

export function isSortOption(value: string): value is SortOption {
  return (SORT_OPTIONS as readonly string[]).includes(value);
}

export function parseSearchQuery(input: Record<string, string | undefined>): ListingSearchQuery {
  const query: ListingSearchQuery = {};
  if (input.q?.trim()) query.q = input.q.trim();
  if (input.city?.trim()) query.city = input.city.trim();
  if (input.neighbourhood?.trim()) query.neighbourhood = input.neighbourhood.trim();
  query.minPrice = parseOptionalNumber(input.minPrice);
  query.maxPrice = parseOptionalNumber(input.maxPrice);
  query.minBeds = parseOptionalNumber(input.minBeds);
  query.minBaths = parseOptionalNumber(input.minBaths);
  if (input.propertyType?.trim()) query.propertyType = input.propertyType.trim();
  if (input.status?.trim()) query.status = input.status.trim();
  query.minSqft = parseOptionalNumber(input.minSqft);
  query.maxSqft = parseOptionalNumber(input.maxSqft);
  query.maxDaysOnMarket = parseOptionalNumber(input.maxDaysOnMarket);
  if (input.sort && isSortOption(input.sort)) query.sort = input.sort;
  query.north = parseOptionalNumber(input.north);
  query.south = parseOptionalNumber(input.south);
  query.east = parseOptionalNumber(input.east);
  query.west = parseOptionalNumber(input.west);
  if (input.favorites === "1") query.favoritesOnly = true;
  return query;
}

export function filterListings(listings: ListingSummary[], query: ListingSearchQuery): ListingSummary[] {
  const needle = query.q?.trim().toLowerCase() ?? "";
  const favoriteIds = query.favoriteIds ? new Set(query.favoriteIds) : null;

  return listings.filter((listing) => {
    if (query.favoritesOnly && favoriteIds && !favoriteIds.has(listing.id)) return false;
    if (query.city && listing.city !== query.city) return false;
    if (query.neighbourhood && listing.neighbourhood !== query.neighbourhood) return false;
    if (query.minPrice !== undefined && listing.price < query.minPrice) return false;
    if (query.maxPrice !== undefined && listing.price > query.maxPrice) return false;
    if (query.minBeds !== undefined && listing.beds < query.minBeds) return false;
    if (query.minBaths !== undefined && listing.baths < query.minBaths) return false;
    if (query.propertyType && listing.propertyType !== query.propertyType) return false;
    if (query.status && listing.status !== query.status) return false;
    if (query.minSqft !== undefined && listing.sqft < query.minSqft) return false;
    if (query.maxSqft !== undefined && listing.sqft > query.maxSqft) return false;
    if (query.maxDaysOnMarket !== undefined && listing.daysOnMarket > query.maxDaysOnMarket) return false;
    if (
      query.north !== undefined &&
      query.south !== undefined &&
      query.east !== undefined &&
      query.west !== undefined
    ) {
      if (listing.lat > query.north || listing.lat < query.south) return false;
      if (listing.lng > query.east || listing.lng < query.west) return false;
    }
    if (!needle) return true;
    const haystack = [
      listing.address,
      listing.neighbourhood,
      listing.city,
      listing.postalCode,
      listing.fakeMlsNumber,
      listing.propertyType,
      listing.sellerBrokerage,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(needle);
  });
}

export function sortListings(listings: ListingSummary[], sort: SortOption = "newest"): ListingSummary[] {
  const copy = [...listings];
  copy.sort((a, b) => {
    switch (sort) {
      case "price-asc":
        return a.price - b.price || a.address.localeCompare(b.address);
      case "price-desc":
        return b.price - a.price || a.address.localeCompare(b.address);
      case "beds-desc":
        return b.beds - a.beds || b.price - a.price;
      case "sqft-desc":
        return b.sqft - a.sqft || b.price - a.price;
      case "dom-asc":
        return a.daysOnMarket - b.daysOnMarket || b.price - a.price;
      case "newest":
      default:
        return b.listedAt.localeCompare(a.listedAt) || a.daysOnMarket - b.daysOnMarket;
    }
  });
  return copy;
}

export function applySearch(listings: ListingSummary[], query: ListingSearchQuery) {
  const filtered = sortListings(filterListings(listings, query), query.sort ?? "newest");
  const truncated = filtered.length > SEARCH_RESULT_CAP;
  return {
    listings: truncated ? filtered.slice(0, SEARCH_RESULT_CAP) : filtered,
    total: filtered.length,
    truncated,
  };
}

function parseOptionalNumber(value: string | undefined): number | undefined {
  if (value === undefined || value.trim() === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}
