import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductPage } from "@/components/shop/ProductPage";
import { getProductBySlug, products } from "@/lib/shop/catalog.mjs";

type PageProps = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  // Preserve the original disabled product URL on the waitlist site.
  const visible = process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT === "true"
    ? products
    : products.filter(product => product.id === "BW-030");
  return visible.map(product => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const product = getProductBySlug((await params).slug);
  if (!product) notFound();
  return {
    title: product.title,
    description: product.description,
    alternates: { canonical: `/shop/${product.slug}/` },
    robots: { index: false, follow: false },
  };
}

export default async function ProductRoute({ params }: PageProps) {
  const product = getProductBySlug((await params).slug);
  if (!product) notFound();
  return <ProductPage product={product} />;
}
