export type SearchFilterState = {
  q: string;
  city: string;
  neighbourhood: string;
  minPrice: string;
  maxPrice: string;
  minBeds: string;
  minBaths: string;
  propertyType: string;
  status: string;
  minSqft: string;
  maxDaysOnMarket: string;
  favoritesOnly: boolean;
};

export const DEFAULT_SEARCH_STATUS = "ACTIVE";

export function countActiveFilters(filters: SearchFilterState): number {
  let count = 0;
  if (filters.q.trim()) count += 1;
  if (filters.city) count += 1;
  if (filters.neighbourhood) count += 1;
  if (filters.minPrice) count += 1;
  if (filters.maxPrice) count += 1;
  if (filters.minBeds) count += 1;
  if (filters.minBaths) count += 1;
  if (filters.propertyType) count += 1;
  if (filters.status && filters.status !== DEFAULT_SEARCH_STATUS) count += 1;
  if (filters.minSqft) count += 1;
  if (filters.maxDaysOnMarket) count += 1;
  if (filters.favoritesOnly) count += 1;
  return count;
}

export function carouselIndexFromScroll(scrollLeft: number, width: number, count: number): number {
  if (count <= 0) return 0;
  if (width <= 0) return 0;
  const raw = Math.round(scrollLeft / width);
  return Math.min(count - 1, Math.max(0, raw));
}

export function nearbySlideIndexes(index: number, count: number, radius = 1): number[] {
  if (count <= 0) return [];
  const start = Math.max(0, index - radius);
  const end = Math.min(count - 1, index + radius);
  const indexes: number[] = [];
  for (let i = start; i <= end; i += 1) indexes.push(i);
  return indexes;
}

export function isDesktopLayout(width: number, breakpoint = 1024): boolean {
  return width >= breakpoint;
}

export function pinPreviewBounds(lat: number, lng: number, pad = 0.00035) {
  return {
    north: lat + pad,
    south: lat - pad,
    east: lng + pad,
    west: lng - pad,
  };
}
