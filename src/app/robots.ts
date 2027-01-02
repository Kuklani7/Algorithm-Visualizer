import type { MetadataRoute } from "next";
import { SITE_ORIGIN } from "@/data/seo";

export const dynamic = "force-static";

/** Personal pages carry `noindex` themselves, which only works if they may be read. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    ...(SITE_ORIGIN && { sitemap: `${SITE_ORIGIN}/sitemap.xml` }),
  };
}
