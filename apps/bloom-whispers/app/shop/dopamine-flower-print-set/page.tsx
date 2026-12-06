import type { Metadata } from "next";
import { ProductPage } from "@/components/shop/ProductPage";
import { pilotProduct } from "@/lib/shop/catalog.mjs";

export const metadata: Metadata = {
  title: pilotProduct.title, description: pilotProduct.description,
  alternates: { canonical: `/shop/${pilotProduct.slug}/` },
  robots: { index: false, follow: false },
};
export default ProductPage;
