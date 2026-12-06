"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatPrice } from "@/lib/shop/catalog.mjs";
import styles from "./Shop.module.css";

type Order = { orderId: string; status: string; title: string; sampleFiles: boolean; amount: number; currency: string; emailSent: boolean; files: { id: string; label: string; url: string }[] };

export function OrderDownloads() {
  const [order, setOrder] = useState<Order | null>(null);
  const [message, setMessage] = useState("Finding your downloads…");
  const [retrying, setRetrying] = useState(false);
  useEffect(() => {
    const controller = new AbortController(); let timer: ReturnType<typeof setTimeout>; let attempts = 0;
    const access = new URLSearchParams(window.location.hash.slice(1)).get("access");
    let orderId = new URLSearchParams(window.location.search).get("order") || "";
    // Receipt tokens never enter localStorage, analytics, API URLs, or the DOM.
    window.history.replaceState(null, "", `/shop/order/${orderId ? `?order=${encodeURIComponent(orderId)}` : ""}`);
    async function loadOrder() {
      try {
        const headers: Record<string, string> = { "content-type": "application/json" };
        if (access) headers.authorization = `Bearer ${access}`;
        const response = await fetch("/api/shop/order", { method: "POST", headers, body: JSON.stringify({ orderId: orderId || undefined }), signal: controller.signal, cache: "no-store" });
        const data = await response.json();
        if (!response.ok || !data.ok) throw new Error(data.message || "We couldn't open your downloads.");
        if (controller.signal.aborted) return;
        orderId = data.orderId;
        window.history.replaceState(null, "", `/shop/order/?order=${encodeURIComponent(orderId)}`);
        setOrder(data);
        if (data.status === "pending" && attempts++ < 10) { setMessage("Your payment is being confirmed. Your downloads will appear here shortly."); timer = setTimeout(loadOrder, 2000); }
        else if (data.status === "pending") setMessage("Payment confirmation is taking a little longer. Please check your download email or refresh this page shortly.");
        else if (data.status === "refunded") setMessage("This order was refunded. Its download access has been closed.");
        else if (data.status !== "paid") setMessage("This checkout wasn't completed. Please return to the shop to try again.");
        else setMessage("");
      } catch (error) { if (!controller.signal.aborted) setMessage(error instanceof Error ? error.message : "We couldn't open your downloads."); }
    }
    if (!access && !orderId) {
      timer = setTimeout(() => setMessage("Please open the private download link in your order email."), 0);
    } else loadOrder();
    return () => { controller.abort(); clearTimeout(timer); };
  }, []);

  async function retryEmail() {
    if (!order) return;
    setRetrying(true);
    try {
      const response = await fetch("/api/shop/retry-delivery", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ orderId: order.orderId }) });
      const result = await response.json();
      setMessage(result.message || "Please check your inbox shortly.");
      if (response.ok) setOrder({ ...order, emailSent: true });
    } catch { setMessage("Your files are available below. Please try the email again shortly."); }
    finally { setRetrying(false); }
  }

  return <article className={styles.receipt}>
    <p className={styles.eyebrow}>A little bloom, just for you</p>
    <h1>{order?.status === "paid" ? "Your downloads are here." : "Your Bloom Whispers order"}</h1>
    <p role="status" aria-live="polite">{message}</p>
    {order?.status === "paid" && <>
      <p>{order.title}</p><p>Test order · {formatPrice(order.amount, order.currency)} · No money charged.</p>
      {order.sampleFiles && <p className={styles.testNote}>This order contains a sample file for testing delivery, rather than the artwork collection.</p>}
      <ul className={styles.downloads}>{order.files.map(file => <li key={file.id}><a href={file.url} download>{file.label}<span aria-hidden="true">↓</span></a></li>)}</ul>
      <p>{order.emailSent ? "We’ve also emailed your access link. Keep it to return to these files for 30 days." : "Your files are ready. Your download email is still being delivered."}</p>
      {!order.emailSent && <button disabled={retrying} onClick={retryEmail}>{retrying ? "Retrying…" : "Retry download email"}</button>}
    </>}
    <p><Link href="/contact">Need help? Send us a note →</Link></p><Link href="/shop">Return to the Bloom Shop</Link>
  </article>;
}
