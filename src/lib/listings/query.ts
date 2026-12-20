import { Prisma } from "@prisma/client";
import { databaseProvider, prisma } from "@/lib/db";
import { PIN_HARD_CAP, SEARCH_PAGE_HARD_CAP, SEARCH_PAGE_SIZE, clampTake } from "@/lib/pagination";
import { toSummary } from "./parse";
import type { ListingSearchQuery, ListingSummary, SortOption } from "./types";
import type { MapPin } from "@/lib/map-cluster";

export const LISTING_SUMMARY_SELECT = {
  id: true,
  slug: true,
  address: true,
  neighbourhood: true,
  city: true,
  province: true,
  postalCode: true,
  municipality: true,
  price: true,
  beds: true,
  baths: true,
  sqft: true,
  lotSqft: true,
  propertyType: true,
  yearBuilt: true,
  fakeMlsNumber: true,
  featured: true,
  status: true,
  lat: true,
  lng: true,
  taxesAnnual: true,
  assessmentValue: true,
  daysOnMarket: true,
  listedAt: true,
  sellerBrokerage: true,
  condoFees: true,
  photosJson: true,
  priceHistoryJson: true,
} satisfies Prisma.ListingSelect;

export const LISTING_PIN_SELECT = {
  id: true,
  slug: true,
  lat: true,
  lng: true,
  price: true,
  status: true,
} satisfies Prisma.ListingSelect;

export type ListingSearchPage = {
  listings: ListingSummary[];
  total: number;
  page: number;
  pageSize: number;
  truncated: boolean;
};

export function listingTextContains(value: string): Prisma.StringFilter {
  if (databaseProvider() === "postgresql") {
    return { contains: value, mode: "insensitive" } as Prisma.StringFilter;
  }
  return { contains: value };
}

export function listingWhere(query: ListingSearchQuery): Prisma.ListingWhereInput {
  const where: Prisma.ListingWhereInput = {};
  if (query.city) where.city = query.city;
  if (query.neighbourhood) where.neighbourhood = query.neighbourhood;
  if (query.propertyType) where.propertyType = query.propertyType;
  if (query.status) where.status = query.status;
  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    where.price = {
      ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
      ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
    };
  }
  if (query.minBeds !== undefined) where.beds = { gte: query.minBeds };
  if (query.minBaths !== undefined) where.baths = { gte: query.minBaths };
  if (query.minSqft !== undefined || query.maxSqft !== undefined) {
    where.sqft = {
      ...(query.minSqft !== undefined ? { gte: query.minSqft } : {}),
      ...(query.maxSqft !== undefined ? { lte: query.maxSqft } : {}),
    };
  }
  if (query.maxDaysOnMarket !== undefined) where.daysOnMarket = { lte: query.maxDaysOnMarket };
  if (
    query.north !== undefined &&
    query.south !== undefined &&
    query.east !== undefined &&
    query.west !== undefined
  ) {
    where.lat = { gte: query.south, lte: query.north };
    where.lng = { gte: query.west, lte: query.east };
  }
  if (query.favoritesOnly) {
    const favoriteIds = query.favoriteIds ?? [];
    where.id = { in: favoriteIds.length > 0 ? favoriteIds : ["__none__"] };
  }
  const needle = query.q?.trim();
  if (needle) {
    const contains = listingTextContains(needle);
    where.OR = [
      { address: contains },
      { neighbourhood: contains },
      { city: contains },
      { postalCode: contains },
      { fakeMlsNumber: contains },
      { propertyType: contains },
      { sellerBrokerage: contains },
    ];
  }
  return where;
}

export function listingOrderBy(sort: SortOption = "newest"): Prisma.ListingOrderByWithRelationInput[] {
  switch (sort) {
    case "price-asc":
      return [{ price: "asc" }, { address: "asc" }];
    case "price-desc":
      return [{ price: "desc" }, { address: "asc" }];
    case "beds-desc":
      return [{ beds: "desc" }, { price: "desc" }];
    case "sqft-desc":
      return [{ sqft: "desc" }, { price: "desc" }];
    case "dom-asc":
      return [{ daysOnMarket: "asc" }, { price: "desc" }];
    case "newest":
    default:
      return [{ listedAt: "desc" }, { daysOnMarket: "asc" }];
  }
}

export async function searchListings(
  query: ListingSearchQuery,
  options: { page?: number; pageSize?: number } = {},
): Promise<ListingSearchPage> {
  const pageSize = clampTake(options.pageSize, SEARCH_PAGE_SIZE, SEARCH_PAGE_HARD_CAP);
  const page = Math.max(1, options.page ?? 1);
  const where = listingWhere(query);
  const [total, rows] = await Promise.all([
    prisma.listing.count({ where }),
    prisma.listing.findMany({
      where,
      select: LISTING_SUMMARY_SELECT,
      orderBy: listingOrderBy(query.sort ?? "newest"),
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  return {
    listings: rows.map(toSummary),
    total,
    page,
    pageSize,
    truncated: total > page * pageSize,
  };
}

export async function searchListingPins(
  query: ListingSearchQuery,
  options: { cap?: number } = {},
): Promise<{ pins: MapPin[]; total: number; truncated: boolean }> {
  const cap = clampTake(options.cap, PIN_HARD_CAP, PIN_HARD_CAP);
  const where = listingWhere(query);
  const [total, rows] = await Promise.all([
    prisma.listing.count({ where }),
    prisma.listing.findMany({
      where,
      select: LISTING_PIN_SELECT,
      take: cap,
    }),
  ]);
  return {
    pins: rows,
    total,
    truncated: total > rows.length,
  };
}

export async function featuredListings(limit = 6): Promise<ListingSummary[]> {
  const rows = await prisma.listing.findMany({
    where: { featured: true, status: "ACTIVE" },
    select: LISTING_SUMMARY_SELECT,
    orderBy: { price: "desc" },
    take: limit,
  });
  return rows.map(toSummary);
}

export function criteriaToListingQuery(criteria: {
  city?: string;
  neighbourhood?: string;
  minPrice?: number;
  maxPrice?: number;
  minBeds?: number;
  minBaths?: number;
  propertyType?: string;
  q?: string;
}): ListingSearchQuery {
  return {
    ...criteria,
    status: "ACTIVE",
    sort: "newest",
  };
}
