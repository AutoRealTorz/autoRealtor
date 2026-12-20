import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/agent", "/buyer", "/api/", "/documents/", "/claim/", "/reset-password", "/unsubscribe/", "/showings/"],
    },
    sitemap: "https://gondova.ca/sitemap.xml",
    host: "https://gondova.ca",
  };
}
