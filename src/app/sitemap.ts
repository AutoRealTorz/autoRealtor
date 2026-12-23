import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { PUBLIC_SITEMAP_PATHS, absoluteUrl } from "@/lib/seo";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = PUBLIC_SITEMAP_PATHS.map((path) => ({
    url: absoluteUrl(path),
    lastModified: now,
    changeFrequency: path === "/" || path === "/listings" ? "daily" : "weekly",
    priority: path === "/" ? 1 : path === "/listings" ? 0.9 : path === "/how-it-works" || path === "/faq" ? 0.7 : 0.6,
  }));

  try {
    const listings = await prisma.listing.findMany({
      select: { slug: true, listedAt: true, source: true, fakeMlsNumber: true },
      take: 500,
      orderBy: { listedAt: "desc" },
    });
    for (const listing of listings) {
      if (listing.source === "sample-idx" || listing.fakeMlsNumber.startsWith("SAMPLE")) continue;
      entries.push({
        url: absoluteUrl(`/listings/${listing.slug}`),
        lastModified: listing.listedAt,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  } catch {
    // Keep the public marketing URLs even if the database is unavailable at build time.
  }

  return entries;
}
