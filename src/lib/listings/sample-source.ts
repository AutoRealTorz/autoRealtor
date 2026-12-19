import { prisma } from "@/lib/db";
import { toDetail, toSummary } from "./parse";
import { LISTING_SUMMARY_SELECT, listingOrderBy, listingWhere, searchListings } from "./query";
import type { ListingDataSource, ListingDetail, ListingSearchQuery, ListingSearchResult, ListingSummary } from "./types";

export class SampleIdxSource implements ListingDataSource {
  id = "sample-idx";
  label = "Sample NSAR-style IDX adapter";

  async search(query: ListingSearchQuery): Promise<ListingSearchResult> {
    const result = await searchListings(query, { page: 1, pageSize: 48 });
    return {
      listings: result.listings,
      total: result.total,
      truncated: result.truncated,
      sourceId: this.id,
      sourceLabel: this.label,
    };
  }

  async getBySlug(slug: string): Promise<ListingDetail | null> {
    const row = await prisma.listing.findUnique({ where: { slug } });
    return row ? toDetail(row) : null;
  }

  async getById(id: string): Promise<ListingDetail | null> {
    const row = await prisma.listing.findUnique({ where: { id } });
    return row ? toDetail(row) : null;
  }

  async comparables(listing: ListingDetail, limit = 3): Promise<ListingSummary[]> {
    const rows = await prisma.listing.findMany({
      where: {
        id: { not: listing.id },
        status: { in: ["ACTIVE", "PENDING", "CONDITIONAL"] },
        city: listing.city,
      },
      select: LISTING_SUMMARY_SELECT,
      take: 24,
    });
    return rows
      .map(toSummary)
      .sort((a, b) => Math.abs(a.price - listing.price) - Math.abs(b.price - listing.price))
      .slice(0, limit);
  }
}

/** Swap this factory when a live NSAR IDX client is approved. Never scrape ViewPoint or POL. */
export function getListingSource(): ListingDataSource {
  return new SampleIdxSource();
}

export { listingOrderBy, listingWhere };
