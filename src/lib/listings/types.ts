export const LISTING_STATUSES = ["ACTIVE", "PENDING", "CONDITIONAL", "SOLD"] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];

export const PROPERTY_TYPES = [
  "Detached",
  "Semi-detached",
  "Row house",
  "Townhouse",
  "Condo",
  "Mini home",
] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

export const SORT_OPTIONS = [
  "newest",
  "price-asc",
  "price-desc",
  "beds-desc",
  "sqft-desc",
  "dom-asc",
] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];

export type ListingPhoto = {
  id: string;
  label: string;
  tone: string;
};

export type HistoryPoint = {
  year: number;
  value: number;
};

export type PriceEvent = {
  date: string;
  event: string;
  price: number;
};

export type ListingSummary = {
  id: string;
  slug: string;
  address: string;
  neighbourhood: string;
  city: string;
  province: string;
  postalCode: string;
  municipality: string;
  price: number;
  beds: number;
  baths: number;
  sqft: number;
  lotSqft: number | null;
  propertyType: string;
  yearBuilt: number;
  fakeMlsNumber: string;
  featured: boolean;
  status: string;
  lat: number;
  lng: number;
  taxesAnnual: number;
  assessmentValue: number;
  daysOnMarket: number;
  listedAt: string;
  sellerBrokerage: string;
  condoFees: number | null;
  photos: ListingPhoto[];
  priceHistory?: PriceEvent[];
};

export type ListingDetail = ListingSummary & {
  description: string;
  heating: string;
  water: string;
  sewer: string;
  parking: string;
  basement: string;
  pidSample: string;
  features: string[];
  assessmentHistory: HistoryPoint[];
  taxHistory: HistoryPoint[];
  priceHistory: PriceEvent[];
  source: string;
};

export type ListingSearchQuery = {
  q?: string;
  city?: string;
  neighbourhood?: string;
  minPrice?: number;
  maxPrice?: number;
  minBeds?: number;
  minBaths?: number;
  propertyType?: string;
  status?: string;
  minSqft?: number;
  maxSqft?: number;
  maxDaysOnMarket?: number;
  sort?: SortOption;
  north?: number;
  south?: number;
  east?: number;
  west?: number;
  favoritesOnly?: boolean;
  favoriteIds?: string[];
};

export type ListingSearchResult = {
  listings: ListingSummary[];
  total: number;
  truncated: boolean;
  sourceId: string;
  sourceLabel: string;
};

export interface ListingDataSource {
  id: string;
  label: string;
  search(query: ListingSearchQuery): Promise<ListingSearchResult>;
  getBySlug(slug: string): Promise<ListingDetail | null>;
  getById(id: string): Promise<ListingDetail | null>;
  comparables(listing: ListingDetail, limit?: number): Promise<ListingSummary[]>;
}

export const SEARCH_RESULT_CAP = 500;
