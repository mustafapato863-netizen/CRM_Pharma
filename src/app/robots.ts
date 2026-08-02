import type { MetadataRoute } from "next";

/**
 * The CRM is an authenticated workspace, so search engines must not crawl
 * operational routes or expose private tenant data.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      disallow: "/",
    },
  };
}
