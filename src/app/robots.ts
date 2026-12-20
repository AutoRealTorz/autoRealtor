import type { MetadataRoute } from "next";
import { PUBLIC_ROBOTS_PATHS, SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: [...PUBLIC_ROBOTS_PATHS],
      disallow: ["/admin", "/agent", "/buyer", "/api/", "/documents/", "/claim/", "/reset-password", "/unsubscribe/", "/showings/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
