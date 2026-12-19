import { prisma } from "@/lib/db";
import { toDetail, toSummary } from "./parse";
import { applySearch } from "./search";
import type { ListingDataSource, ListingDetail, ListingSearchQuery, ListingSearchResult, ListingSummary } from "./types";

export class SampleIdxSource implements ListingDataSource {
  id = "sample-idx";
  label = "Sample NSAR-style IDX adapter";

  async search(query: ListingSearchQuery): Promise<ListingSearchResult> {
    const rows = await prisma.listing.findMany();
    const summaries = rows.map(toSummary);
    const result = applySearch(summaries, query);
    return {
      ...result,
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
