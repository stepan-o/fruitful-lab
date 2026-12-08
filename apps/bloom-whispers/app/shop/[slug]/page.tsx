import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductPage } from "@/components/shop/ProductPage";
import { shopIndexable, storefrontProducts } from "@/lib/shop/storefront";

type PageProps = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return storefrontProducts().map(product => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = storefrontProducts().find(item => item.slug === slug);
  if (!product) notFound();
  return {
    title: product.title,
    description: product.description,
    alternates: { canonical: `/shop/${product.slug}/` },
    robots: { index: shopIndexable(), follow: shopIndexable() },
  };
}

export default async function ProductRoute({ params }: PageProps) {
  const { slug } = await params;
  const product = storefrontProducts().find(item => item.slug === slug);
  if (!product) notFound();
  return <ProductPage product={product} />;
}
