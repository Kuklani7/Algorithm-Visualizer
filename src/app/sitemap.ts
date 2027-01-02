import type { MetadataRoute } from "next";
import { ALL_ENTRIES, CATEGORY_IDS } from "@/algorithms/catalog";
import { SITE_ORIGIN } from "@/data/seo";
import { PATHS } from "@/learning/paths";

export const dynamic = "force-static";

const PAGES = [
  "/",
  "/algorithms",
  "/playground",
  "/compare",
  "/benchmark",
  "/learn",
  "/practice",
  "/challenges",
  "/counterexamples",
  "/complexity",
  "/recommend",
  "/correctness",
  "/instructor",
  "/about",
  "/privacy",
];

/** Needs absolute addresses, so it stays empty until the origin is known. */
export default function sitemap(): MetadataRoute.Sitemap {
  if (!SITE_ORIGIN) return [];
  return [
    ...PAGES,
    ...CATEGORY_IDS.map((id) => `/algorithms/${id}`),
    ...ALL_ENTRIES.map((e) => e.href),
    ...PATHS.map((p) => `/learn/${p.id}`),
  ].map((path) => ({ url: `${SITE_ORIGIN}${path}` }));
}
