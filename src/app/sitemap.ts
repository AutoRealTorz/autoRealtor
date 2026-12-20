import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";

export const revalidate = 3600;

const STATIC_PATHS = ["/", "/listings", "/listings/paste", "/cashback", "/cashback/terms", "/login", "/register"] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = STATIC_PATHS.map((path) => ({
    url: `https://gondova.ca${path === "/" ? "" : path}`,
    lastModified: now,
    changeFrequency: path === "/" || path === "/listings" ? "daily" : "weekly",
    priority: path === "/" ? 1 : path === "/listings" ? 0.9 : 0.6,
  }));

  try {
    const listings = await prisma.listing.findMany({
      select: { slug: true, listedAt: true },
      take: 500,
      orderBy: { listedAt: "desc" },
    });
    for (const listing of listings) {
      entries.push({
        url: `https://gondova.ca/listings/${listing.slug}`,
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
