import type { Metadata } from "next";
import "./site-fonts.css";
import "./globals.css";
import { DirectTracking } from "@/components/DirectTracking";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { CANONICAL_URL, SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

const preloadedFonts = ["/assets/fonts/0484562807a97172-s.p.woff2", "/assets/fonts/7b89a4fd5e90ede0-s.p.woff2", "/assets/fonts/7db6c35d839a711c-s.p.woff2", "/assets/fonts/8888a3826f4a3af4-s.p.woff2", "/assets/fonts/b957ea75a84b6ea7-s.p.woff2", "/assets/fonts/eafabf029ad39a43-s.p.woff2"];

export const metadata: Metadata = {
  metadataBase: new URL(CANONICAL_URL),
  applicationName: SITE_NAME,
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "flower meanings",
    "flower symbolism",
    "Bloom Whispers",
    "language of flowers",
    "flower folklore",
    "flower rituals",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    url: CANONICAL_URL,
    siteName: SITE_NAME,
    type: "website",
    images: [
      {
        url: "/assets/hero-midnight-garden.png",
        width: 1800,
        height: 1200,
        alt: "Bloom Whispers midnight botanical garden",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    images: ["/assets/hero-midnight-garden.png"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <head>{preloadedFonts.map(href=><link key={href} rel="preload" as="font" href={href} type="font/woff2" crossOrigin="anonymous" />)}</head>
      <body>
        <DirectTracking />
        <SiteHeader />
        <main>{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
