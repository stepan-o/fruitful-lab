import { notFound } from "next/navigation";
import { CheckoutButton } from "@/components/shop/CheckoutButton";

const prints = new Map([
  ["BW-4570908587", "Blue Butterfly with Yellow Flower"],
  ["BW-4570899691", "Eucalyptus Vase"],
  ["BW-014", "Calm Botanical Wreath"],
]);

export const metadata = { robots: { index: false, follow: false } };
export const dynamicParams = false;
export function generateStaticParams() {
  return [...prints.keys()].map(product => ({ product }));
}
export default async function Rehearsal({ params }: { params: Promise<{ product: string }> }) {
  const { product } = await params;
  const title = prints.get(product);
  if (!title || process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT !== "true") notFound();
  return <article><h1>{title}</h1><p>US$4.89 including applicable tax</p><CheckoutButton productId={product} /></article>;
}
