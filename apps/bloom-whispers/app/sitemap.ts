import type { MetadataRoute } from "next";
import { getAllJournalPosts } from "@/lib/journalPosts";
import { CANONICAL_URL } from "@/lib/site";
import { shopIndexable, storefrontProducts } from "@/lib/shop/storefront";

export const dynamic = "force-static";

const STATIC_ROUTES = [
  "",
  "/flower-meaning-guide",
  "/flower-message-quiz",
  "/journal",
  "/podcast",
  "/shop",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
  "/affiliate-disclosure",
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const journalRoutes = getAllJournalPosts().flatMap((post) => [
    ...(post.interiors ? [] : [`/journal/${post.slug}`]),
    ...post.legacyPaths,
  ]);

  const shopRoutes = shopIndexable() ? storefrontProducts().map(product => `/shop/${product.slug}/`) : [];

  return [...STATIC_ROUTES, ...journalRoutes, ...shopRoutes].map((route) => ({
    url: `${CANONICAL_URL}${route}`,
    lastModified: now,
  }));
}
