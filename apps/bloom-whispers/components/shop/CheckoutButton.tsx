"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { checkoutAttribution } from "@/lib/shop/browser";
import styles from "./Shop.module.css";

export function CheckoutButton({ productId }: { productId: string }) {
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
        if (!controller.signal.aborted) setAvailability({ ready: response.ok && data.ok === true && data.mode === "test" && data.productId === productId, sampleFiles: data.sampleFiles, message: data.message });
      }).catch(() => { if (!controller.signal.aborted) setAvailability({ ready: false, message: "Checkout is being prepared. Please check back soon." }); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [productId]);

  async function startCheckout() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/shop/checkout", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ productId, measurementConsent: consent, attribution: checkoutAttribution(consent) }) });
      const data = await response.json();
      if (!response.ok || !data.ok || data.mode !== "test") throw new Error(data.message || "We couldn't open checkout. Please try again.");
      const url = new URL(data.url);
      if (url.origin !== "https://checkout.stripe.com") throw new Error("We couldn't open checkout. Please try again.");
      window.location.assign(url.toString());
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Please try again."); setBusy(false); }
  }

  return <div className={styles.checkout}>
    <p className={styles.testNote}>Shop preview · test checkout only. No money will be charged.
      {availability.sampleFiles ? " This checkout delivers a sample file to test download access." : ""}</p>
    <label className={styles.consent}>
      <input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} />
      <span>Allow purchase measurement with Google and Pinterest. Optional; you can buy without it. <Link href="/privacy">Privacy details</Link></span>
    </label>
    <button className={styles.buyButton} onClick={startCheckout} disabled={loading || busy || !availability.ready} aria-describedby="checkout-status">
      {busy ? "Opening secure checkout…" : loading ? "Checking availability…" : availability.ready ? "Try test checkout →" : "Coming soon"}
    </button>
    <p id="checkout-status" role="status" className={styles.status}>{error || (!loading && !availability.ready ? availability.message || "Checkout is being prepared." : "")}</p>
  </div>;
}
