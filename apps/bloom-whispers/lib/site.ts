import { isListingReview, storefrontMode } from "./shop/storefront";

export const SITE_NAME = "Bloom Whispers";
export const CANONICAL_URL = "https://bloomwhispers.com";
export const SITE_DESCRIPTION =
  "A magical editorial flower world for flower meanings, symbolism, folklore, rituals, and future floral treasures.";
export const CONTACT_EMAIL = "hello@bloomwhispers.com";

export const SHOP_LINK = { label: storefrontMode() === "live" || isListingReview() ? "Shop" : "Shop Soon", href: "/shop" } as const;

export const PRIMARY_NAV = [
  { label: "Flower Meaning Guide", href: "/flower-meaning-guide" },
  { label: "Journal", href: "/journal" },
  { label: "Podcast", href: "/podcast" },
  { label: "Quiz", href: "/flower-message-quiz" },
  { label: "About", href: "/about" },
  SHOP_LINK,
] as const;

export const FOOTER_LINKS = [
  { label: "Flower Meaning Guide", href: "/flower-meaning-guide" },
  { label: "Journal", href: "/journal" },
  { label: "Podcast", href: "/podcast" },
  { label: "About", href: "/about" },
  SHOP_LINK,
  { label: "Contact", href: "/contact" },
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
  { label: "Affiliate Disclosure", href: "/affiliate-disclosure" },
] as const;
