import type { Metadata } from "next";
import { SITE } from "./site";

function findOrigin(): string | null {
  const own = process.env.NEXT_PUBLIC_SITE_URL;
  // Vercel sets the second one on its own.
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const url = own || (vercel && `https://${vercel}`);
  return url && URL.canParse(url) ? new URL(url).origin : null;
}
/** Where the site is published, or null when nobody has said so. Nothing is guessed. */
export const SITE_ORIGIN = findOrigin();

/**
 * Canonical address and link preview of a page. Both need absolute addresses, so they are
 * left out until the origin is known.
 */
export function seo(path: string, image = "home"): Metadata {
  if (!SITE_ORIGIN) return {};
  return {
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: SITE.name,
      url: path,
      images: [{ url: `/og/${image}.jpg`, width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image" },
  };
}
