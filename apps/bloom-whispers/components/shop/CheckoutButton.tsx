"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { optedInProductVisit } from "@/lib/shop/pinterest";
import { checkoutAttribution } from "@/lib/shop/browser";
import type { CheckoutMode } from "@/lib/shop/storefront";
import styles from "./Shop.module.css";
import listingStyles from "./ProductListing.module.css";

export function CheckoutButton({ productId, mode = "test", listing = false, buyLabel = "Buy digital download" }: { productId: string; mode?: CheckoutMode; listing?: boolean; buyLabel?: string }) {
  const [availability, setAvailability] = useState<{ ready: boolean; sampleFiles?: boolean; message?: string }>({ ready: false });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/shop/availability?productId=${encodeURIComponent(productId)}`, { signal: controller.signal, cache: "no-store" })
      .then(async response => {
        const data = await response.json();
        if (!controller.signal.aborted) setAvailability({
          ready: response.ok && data.ok === true && data.mode === mode && data.productId === productId
            && (mode === "test" || data.sampleFiles === false),
          sampleFiles: data.sampleFiles,
          message: data.message,
        });
      }).catch(() => { if (!controller.signal.aborted) setAvailability({ ready: false, message: "Checkout is being prepared. Please check back soon." }); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [productId, mode]);

  async function startCheckout() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/shop/checkout", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ productId, measurementConsent: consent, ...(consent ? { measurementVersion: "shop-google-pinterest-v2" } : {}), attribution: checkoutAttribution(consent) }) });
      const data = await response.json();
      if (!response.ok || !data.ok || data.mode !== mode) throw new Error(data.message || "We couldn't open checkout. Please try again.");
      const url = new URL(data.url);
      if (url.origin !== "https://checkout.stripe.com") throw new Error("We couldn't open checkout. Please try again.");
      window.location.assign(url.toString());
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Please try again."); setBusy(false); }
  }

  const action = mode === "live" ? buyLabel : "Try test checkout";
  let buttonLabel = listing ? action : action + " →";
  if (busy) buttonLabel = "Opening secure checkout…";
  else if (!listing && loading) buttonLabel = "Checking availability…";
  else if (!listing && !availability.ready) buttonLabel = "Coming soon";

  let status = error;
  if (!status && listing && loading) status = "Checking availability…";
  if (!status && !loading && !availability.ready) status = availability.message || "Checkout is being prepared.";
  const consentControl = <label className={styles.consent}>
    <input type="checkbox" checked={consent} onChange={event => {
      setConsent(event.target.checked);
      if (event.target.checked && mode === "live") optedInProductVisit(productId);
    }} />
    <span>Allow Google Analytics and Pinterest to measure this visit and purchase. This is optional. <Link href="/privacy/#purchase-measurement">Privacy details</Link></span>
  </label>;
  return <div className={listing ? listingStyles.checkout : styles.checkout}>
    {mode === "test" && <p className={styles.testNote}>Shop preview · test checkout only. No money will be charged.
      {availability.sampleFiles ? " This checkout delivers a sample file to test download access." : ""}</p>}
    {!listing && consentControl}
    <button className={listing ? listingStyles.buy : styles.buyButton} onClick={startCheckout} disabled={loading || busy || !availability.ready} aria-describedby="checkout-status">
      {buttonLabel}
    </button>
    <p id="checkout-status" role="status" className={listing ? listingStyles.status : styles.status}>{status}</p>
    {listing && consentControl}
  </div>;
}

export function DirectPurchaseFallback({productId,buyLabel}:{productId:string;buyLabel:string}) {
  const [opened,setOpened]=useState(false);
  return <details className={listingStyles.directBuy} id="single-item-checkout" onToggle={event => {
    if (event.currentTarget.open) setOpened(true);
  }}>
    <summary>Buy this item separately</summary>
    {opened && <CheckoutButton productId={productId} mode="live" buyLabel={buyLabel} listing />}
  </details>;
}
