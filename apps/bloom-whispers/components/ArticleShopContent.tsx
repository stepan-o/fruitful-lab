"use client";

import type { MouseEvent } from "react";
import { getChoices } from "@/lib/shop/cookies";

type ArticleShopTarget = {
  productId: string;
  productSlug: string;
  productUrl: string;
};

type Props = {
  articleSlug: string;
  target: ArticleShopTarget;
  className: string;
  html: string;
};

export function ArticleShopContent({ articleSlug, target, className, html }: Props) {
  // The approved article fragment contains both the inline link and the product card.
  function track(event: MouseEvent<HTMLElement>) {
    if (event.defaultPrevented || event.button !== (event.type === "auxclick" ? 1 : 0)) return;
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>("a[href]");
    if (!link || link.href !== target.productUrl || !getChoices()?.analytics) return;

    const analytics = window as Window & { dataLayer?: unknown[]; gtag?: unknown };
    if (typeof analytics.gtag !== "function" || !Array.isArray(analytics.dataLayer)) return;
    // DirectTracking queues GA commands as Arguments objects, not arrays or GTM events.
    const queue = analytics.dataLayer;
    const enqueue: (...args: unknown[]) => void = function () {
      // eslint-disable-next-line prefer-rest-params
      queue.push(arguments);
    };
    enqueue("event", "article_shop_click", {
      article_slug: articleSlug,
      product_id: target.productId,
      product_slug: target.productSlug,
      link_placement: link.closest("aside") ? "product_card" : "inline",
    });
  }

  return (
    <section
      className={className}
      onClick={track}
      onAuxClick={track}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
