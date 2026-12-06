import type { Metadata } from "next";
import { OrderDownloads } from "@/components/shop/OrderDownloads";
export const metadata: Metadata = { title: "Your downloads", robots: { index: false, follow: false }, referrer: "no-referrer" };
export default function OrderPage() { return <OrderDownloads />; }
