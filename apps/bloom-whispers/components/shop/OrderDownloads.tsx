"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { formatPrice } from "@/lib/shop/catalog.mjs";
import type { CheckoutMode } from "@/lib/shop/storefront";
import styles from "./Shop.module.css";

const DownloadCheck = dynamic(() => import("./DownloadCheck").then(module => module.DownloadCheck));

type Download = { id: string; label: string; url: string };
type SizeDownload = Download & (
  | { kind: "prints"; frameSizes: string; bytes: number }
  | { kind: "guide"; bytes: number }
);
type Order = {
  orderId: string; productId?: string; mode?: CheckoutMode; status: string; title: string; sampleFiles: boolean;
  items?: {id:string;title:string;version:string;files:(Download & Partial<{kind:string;frameSizes:string;bytes:number}>)[]}[];
  amount: number; currency: string; emailSent: boolean;
} & (
  | { productId?: "BW-030"; filesVersion: "v2"; files: SizeDownload[] }
  | { productId: "BW-034"; filesVersion: "v2"; files: Download[] }
  | { filesVersion: "cart"; files: Download[] }
  | { filesVersion?: "v1" | "sample"; files: Download[] }
);

function FrameDownloads({ files }: { files: SizeDownload[] }) {
  return <>
    <p>Choose your frame size, then open the ZIP to find all 21 prints. If your frame has a mat, choose the print size listed on the mat.</p>
    <ul className={styles.frameChoices} aria-label="Download prints by frame size">
      {files.filter(file => file.kind === "prints").map(file => <li key={file.id}>
        <a href={file.url} download>
          <span>
            <strong>{file.frameSizes}</strong>
            <small>{file.label} · ZIP · {(file.bytes / 1_000_000).toFixed(1)} MB</small>
          </span>
          <span aria-hidden="true">↓</span>
        </a>
      </li>)}
    </ul>
    <section className={styles.guideSection} aria-labelledby="print-guides">
      <h2 id="print-guides">Size and printing guides</h2>
      <ul className={styles.guideLinks}>
        {files.filter(file => file.kind === "guide").map(file => <li key={file.id}>
          <a href={file.url} download>{file.label} (PDF)<span aria-hidden="true">↓</span></a>
        </li>)}
      </ul>
    </section>
  </>;
}

export function OrderDownloads() {
  const [order, setOrder] = useState<Order | null>(null);
  const [message, setMessage] = useState("Finding your downloads…");
  const [retrying, setRetrying] = useState(false);
  const [checkDownloads, setCheckDownloads] = useState(false);
  const receiptEntry = useRef<{ access: string | null; order: string; check: boolean } | null>(null);
  useEffect(() => {
    const controller = new AbortController(); let timer: ReturnType<typeof setTimeout>; let attempts = 0;
    // Remember the original entry across React's development effect re-run.
    if (!receiptEntry.current) {
      const query = new URLSearchParams(window.location.search);
      receiptEntry.current = {
        access: new URLSearchParams(window.location.hash.slice(1)).get("access"),
        order: query.get("order") || "",
        check: window.location.origin === "https://bloom-whispers-shop-pilot.pages.dev" && query.get("check") === "downloads",
      };
    }
    const { access, check } = receiptEntry.current;
    let orderId = receiptEntry.current.order;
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
        receiptEntry.current = { access: null, order: orderId, check };
        window.history.replaceState(null, "", `/shop/order/?order=${encodeURIComponent(orderId)}`);
        setOrder(data);
        if(data.status==="paid" && data.filesVersion==="cart" && Array.isArray(data.items)){
          const {clearPaidCart}=await import("./Cart");
          clearPaidCart(data.orderId,data.items.map((item:{id:string})=>item.id));
        }
        setCheckDownloads(check);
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

  // Receipts issued before multi-product support have no product ID and belong to the bundle.
  const byFrameSize = order?.status === "paid" && order.filesVersion === "v2"
    && (order.productId === undefined || order.productId === "BW-030");
  const downloadsHeading = byFrameSize ? "What size is your frame?" : "Your downloads are here.";

  return <article className={byFrameSize ? `${styles.receipt} ${styles.sizeReceipt}` : styles.receipt}>
    <p className={styles.eyebrow}>{byFrameSize ? order.title : "A little bloom, just for you"}</p>
    <h1>{order?.status === "paid" ? downloadsHeading : "Your Bloom Whispers order"}</h1>
    <p role="status" aria-live="polite">{message}</p>
    {order?.status === "paid" && <>
      {!byFrameSize && <p>{order.title}</p>}
      {order.mode === "live"
        ? <p>Amount paid · {formatPrice(order.amount, order.currency)}</p>
        : <p>Test order · {formatPrice(order.amount, order.currency)} · No money charged.</p>}
      {order.sampleFiles && <p className={styles.testNote}>This order contains a sample file for testing delivery.</p>}
      {order.filesVersion==="cart" ? order.items?.map(item=><section key={item.id}><h2>{item.title}</h2>
        {item.id==="BW-030" && item.version==="v2" ? <FrameDownloads files={item.files as SizeDownload[]} /> :
        <ul className={styles.downloads}>{item.files.map(file=><li key={file.id}><a href={file.url} download>{file.label}<span aria-hidden="true">↓</span></a></li>)}</ul>}</section>) : byFrameSize ? <FrameDownloads files={order.files} /> :
        <ul className={styles.downloads}>{order.files.map(file => <li key={file.id}><a href={file.url} download>{file.label}<span aria-hidden="true">↓</span></a></li>)}</ul>}
      {byFrameSize && checkDownloads && <DownloadCheck orderId={order.orderId} files={order.files} />}
      <p>{order.emailSent ? "We’ve also emailed your access link. Keep it to return to these files for 30 days." : "Your files are ready. Your download email is still being delivered."}</p>
      {!order.emailSent && <button disabled={retrying} onClick={retryEmail}>{retrying ? "Retrying…" : "Retry download email"}</button>}
    </>}
    <p><Link href="/contact">Need help? Send us a note →</Link></p><Link href="/shop">Return to the Bloom Shop</Link>
  </article>;
}
