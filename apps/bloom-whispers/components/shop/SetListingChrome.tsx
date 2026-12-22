"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { PRIMARY_NAV } from "@/lib/site";

function useSetPage() {
  return usePathname()?.replace(/\/$/, "") === "/shop/dopamine-flower-print-set";
}

export function SetMenu() {
  const menu = useRef<HTMLDialogElement>(null);
  const isSet = useSetPage();

  useEffect(() => {
    if (!isSet) return;
    const wide = matchMedia("(min-width: 801px)");
    const close = () => { if (wide.matches) menu.current?.close(); };
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, [isSet]);

  if (!isSet) return null;
  return <>
    <button type="button" className="set-menu" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>
      <svg width="18" height="16" viewBox="0 0 18 16" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path d="M0 2h18M0 8h18M0 14h18" />
      </svg>
      Menu
    </button>
    <dialog className="set-links" ref={menu} aria-label="Site menu">
      <button type="button" onClick={() => menu.current?.close()}>Close menu ×</button>
      <nav aria-label="Browse Bloom Whispers">
        {PRIMARY_NAV.map(item => <Link href={item.href} key={item.href} onClick={() => menu.current?.close()}>{item.label}</Link>)}
      </nav>
    </dialog>
  </>;
}

// The native lazy-load threshold would fetch the large footer before the first scroll.
export function FooterArtwork({ children }: { children: ReactNode }) {
  const isSet = useSetPage();
  const marker = useRef<HTMLSpanElement>(null);
  const [nearby, setNearby] = useState(false);

  useEffect(() => {
    if (!isSet || nearby || !marker.current || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setNearby(true);
    }, { rootMargin: "240px" });
    observer.observe(marker.current);
    return () => observer.disconnect();
  }, [isSet, nearby]);

  if (!isSet || nearby) return children;
  return <span ref={marker} aria-hidden="true" style={{ position: "absolute", top: 0, left: 0, width: 1, height: 1 }} />;
}
