import type { MetadataRoute } from "next";
import { AUTH_NOINDEX_PATHS, PUBLIC_ROBOTS_PATHS, SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: [...PUBLIC_ROBOTS_PATHS],
      disallow: [
        "/admin",
        "/agent",
        "/buyer",
        "/api/",
        "/documents/",
        "/showings/",
        ...AUTH_NOINDEX_PATHS,
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
