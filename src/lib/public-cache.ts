import { unstable_cache } from "next/cache";
import { featuredListings } from "@/lib/listings/query";
import { getListingSource } from "@/lib/listings/sample-source";

export const getCachedFeaturedListings = unstable_cache(async () => featuredListings(6), ["featured-listings"], {
  revalidate: 60,
  tags: ["listings"],
});

export const getCachedListingBySlug = unstable_cache(
  async (slug: string) => getListingSource().getBySlug(slug),
  ["listing-by-slug"],
  { revalidate: 60, tags: ["listings"] },
);

export const getCachedComparables = unstable_cache(
  async (listingId: string) => {
    const listing = await getListingSource().getById(listingId);
    if (!listing) return [];
    return getListingSource().comparables(listing);
  },
  ["listing-comparables"],
  { revalidate: 60, tags: ["listings"] },
);
