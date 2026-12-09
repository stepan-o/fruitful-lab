"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import shop from "./Shop.module.css";
import styles from "./FramedShopGrid.module.css";

import { campaignQuery } from "@/lib/shop/campaign.mjs";

const categories = [
  ["all", "Shop all"], ["hydrangea", "Hydrangea Prints"], ["neutral", "Neutral Botanical Prints"],
  ["dark", "Dark Floral Prints"], ["color", "Colorful Flower Prints"],
] as const;

type Item = {
  slug: string; name: string; price: string; format: string; tags: string[]; primary: string;
  primaryAlt: string; second: string | null; scene: string; kit: boolean;
};

function subscribe(callback: () => void) {
  window.addEventListener("hashchange", callback);
  window.addEventListener("popstate", callback);
  return () => {
    window.removeEventListener("hashchange", callback);
    window.removeEventListener("popstate", callback);
  };
}

function selectedCategory() {
  const hash = window.location.hash.slice(1);
  return categories.find(([key]) => key === hash)?.[0] ?? "all";
}

function Card({ item, index, query }: { item: Item; index: number; query: string }) {
  const [second, setSecond] = useState(false);
  const cue = item.kit ? (second ? "Show sheets" : "See journal") : (second ? "Show frame" : "View in room");
  const href = `/shop/${item.slug}/${query ? "?" + query : ""}`;
  const primary = <Image src={item.primary} alt={item.primaryAlt} width={700} height={700}
    loading={index < 3 ? "eager" : "lazy"} aria-hidden={second} data-view="first" />;
  return <li>
    <div className={styles.media} data-pair={item.slug} data-show-secondary={second}
      onPointerEnter={e => { if (item.second && e.pointerType === "mouse") setSecond(true); }}
      onPointerLeave={e => { if (e.pointerType === "mouse") setSecond(false); }}>
      <Link href={href} prefetch={false} className={styles.imageLink} data-image-link={item.slug}
        aria-label={`View ${item.name} details`}>
        {primary}
        {item.second && <Image src={item.second} alt={item.scene} width={700} height={700} loading="lazy"
          data-view="second" className={styles.second} aria-hidden={!second} />}
      </Link>
      {item.second && <button type="button" className={styles.cue} aria-label={`${cue} for ${item.name}`}
        aria-pressed={second} onClick={() => setSecond(value => !value)}>
        <span>{cue}</span>
      </button>}
    </div>
    <Link href={href} prefetch={false} data-product={item.slug} className={styles.caption}>
      <h2>{item.name}</h2><span className={styles.price}>{item.price}</span>
      <span className={styles.format}>{item.format}</span>
    </Link>
  </li>;
}

export function FramedShopGrid({ items, catalogLabel }: { items: Item[]; catalogLabel: string }) {
  const selected = useSyncExternalStore(subscribe, selectedCategory, () => "all");
  const query = useSyncExternalStore(subscribe, () => campaignQuery(window.location.search), () => "");
  const visible = selected === "all" ? items : items.filter(item => item.tags.includes(selected));
  return <article className={styles.catalog}>
    <header className={styles.intro}>
      <h1 className={shop.catalogTitle}>Printable Botanical Wall Art</h1>
      <p><span className={styles.wide}>Botanical prints and paper goods to download. Frames shown for styling.</span>
        <span className={styles.short}>Digital downloads. Frames shown for styling.</span></p>
    </header>
    <nav className={styles.categories} aria-label="Shop categories">{categories.map(([key, label]) =>
      <button key={key} type="button" data-filter={key} aria-pressed={key === selected}
        onClick={() => { window.location.hash = key; }}>{label}</button>
    )}</nav>
    <p className={styles.count} role="status">{visible.length} {visible.length === 1 ? "product" : "products"}</p>
    <ul className={styles.grid} aria-label={catalogLabel}>{visible.map((item, index) =>
      <Card key={item.slug} item={item} index={index} query={query} />)}</ul>
  </article>;
}
