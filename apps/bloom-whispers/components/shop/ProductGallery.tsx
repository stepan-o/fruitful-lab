"use client";

import Image from "next/image";
import { useRef, useState, type KeyboardEvent, type TouchEvent } from "react";
import listingStyles from "./ProductGallery.module.css";
import defaultStyles from "./Shop.module.css";

type ProductPhoto = {
  src: string;
  alt: string;
  thumbnail: string;
  caption?: string;
  crop?: string;
};

type ProductVideo = ProductPhoto & { poster: string };

type GalleryProps = {
  photos: readonly ProductPhoto[];
  layout?: "listing";
  bundle?: boolean;
  video?: ProductVideo;
  finalVideo?: ProductVideo;
};

export function ProductGallery({ photos, layout, video, finalVideo, bundle }: GalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const startTouch = useRef<{ x: number; y: number } | null>(null);
  const skipZoomTap = useRef(false);
  const zoomDialog = useRef<HTMLDialogElement>(null);
  const [zoomOpen, setZoomOpen] = useState(false);
  const isListing = layout === "listing";
  const hasVideo = isListing && Boolean(video || finalVideo);
  const insertVideoAt = bundle ? 2 : 1;
  const media: readonly (ProductPhoto | ProductVideo)[] = hasVideo
    ? [
        ...photos.slice(0, insertVideoAt),
        ...(video ? [video] : []),
        ...photos.slice(insertVideoAt),
        ...(finalVideo ? [finalVideo] : []),
      ]
    : photos;
  const active = media[activeIndex];
  if (!active) return null;
  const isVideo = "poster" in active;

  const styles = isListing ? listingStyles : defaultStyles;
  const hasChoices = media.length > 1;

  function select(index: number, moveFocus = false) {
    const next = (index + media.length) % media.length;
    if (next !== activeIndex && player.current && !player.current.paused) player.current.pause();
    setActiveIndex(next);
    const rail = strip.current;
    const button = rail?.children[next] as HTMLButtonElement | undefined;
    if (!rail || !button) return;
    if (moveFocus) button.focus({ preventScroll: true });
    // Only scroll the thumbnail rail. Selecting art should not move the page.
    const left = button.offsetLeft;
    const right = left + button.offsetWidth;
    if (left < rail.scrollLeft) rail.scrollLeft = left;
    else if (right > rail.scrollLeft + rail.clientWidth) rail.scrollLeft = right - rail.clientWidth;
    const top = button.offsetTop;
    const bottom = top + button.offsetHeight;
    if (top < rail.scrollTop) rail.scrollTop = top;
    else if (bottom > rail.scrollTop + rail.clientHeight) rail.scrollTop = bottom - rail.clientHeight;
  }

  function handleThumbnailKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const destinations: Record<string, number> = {
      ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: media.length - 1,
    };
    if (isListing) {
      destinations.ArrowUp = index - 1;
      destinations.ArrowDown = index + 1;
    }
    if (!(event.key in destinations)) return;
    event.preventDefault();
    select(destinations[event.key], true);
  }

  function beginSwipe(event: TouchEvent<HTMLDivElement>) {
    const touch = event.touches[0];
    skipZoomTap.current = false;
    startTouch.current = event.touches.length === 1 && !(event.target as Element).closest("video, button:not([data-zoom-photo])")
      ? { x: touch.clientX, y: touch.clientY }
      : null;
  }

  function endSwipe(event: TouchEvent<HTMLDivElement>) {
    const start = startTouch.current;
    startTouch.current = null;
    if (!start || !event.changedTouches.length) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    skipZoomTap.current = Math.abs(dx) > 12 || Math.abs(dy) > 12;
    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      select(activeIndex + (dx < 0 ? 1 : -1));
    }
  }

  function stepButton(previous: boolean) {
    return <button type="button" className={styles.galleryStep}
      aria-label={`${previous ? "Previous" : "Next"} ${hasVideo ? "gallery item" : "photo"}`}
      onClick={() => select(activeIndex + (previous ? -1 : 1))}>
      {isListing
        ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d={previous ? "m14.5 5.5-6.5 6.5 6.5 6.5" : "m9.5 5.5 6.5 6.5-6.5 6.5"}
              stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        : previous ? "←" : "→"}
    </button>;
  }

  function openZoom() {
    if (skipZoomTap.current) {
      skipZoomTap.current = false;
      return;
    }
    setZoomOpen(true);
    zoomDialog.current?.showModal();
  }

  return <section className={bundle ? `${styles.gallery} ${listingStyles.bundle}` : styles.gallery} aria-label={hasVideo ? "Product photos and video" : "Product photos"}>
    <figure className={styles.galleryFigure}>
      <div className={styles.photoStage} data-overview={bundle && activeIndex === 0 ? "" : undefined}
        onTouchStart={isListing && hasChoices ? beginSwipe : undefined}
        onTouchEnd={isListing && hasChoices ? endSwipe : undefined}
        onTouchCancel={() => { startTouch.current = null; }}>
        {isVideo
          ? <video key={active.src} ref={player} className={listingStyles.video} controls playsInline preload={active.src.startsWith("https://") ? "none" : "metadata"}
              poster={active.poster} src={active.src} aria-label={active.alt} />
          : <div className={active.crop === "overview" ? defaultStyles.overviewCrop : styles.photoFrame}>
            <Image src={active.src} alt={active.alt} width={1280} height={1280}
              draggable={false} preload={activeIndex === 0}
              sizes={isListing
                ? "(max-width: 760px) calc(100vw - 32px), (max-width: 1280px) 56vw, 740px"
                : "(max-width: 760px) calc(100vw - 40px), (max-width: 1280px) 48vw, 576px"} />
            {isListing && <button type="button" className={listingStyles.enlarge} data-zoom-photo
              aria-label={`Enlarge photo: ${active.caption || active.alt}`} onClick={openZoom}>
              <span className={listingStyles.zoomIcon} aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                  <circle cx="10" cy="10" r="6.5" /><path d="m15 15 5 5M7 10h6m-3-3v6" />
                </svg>
              </span>
            </button>}
          </div>}
        {isListing && hasChoices && <div className={styles.stepOverlay}>
          {stepButton(true)}{stepButton(false)}
        </div>}
      </div>
      <figcaption className={styles.photoCaption} role={hasChoices ? "status" : undefined} aria-live="polite" aria-atomic="true">
        {hasChoices && <span>{isVideo ? "Video" : "Photo"} {activeIndex + 1} of {media.length}</span>}
        {active.caption && <span>{active.caption}</span>}
      </figcaption>
      {bundle && <div className={listingStyles.shortcuts}>
        {activeIndex === 0 ? <>
          <button type="button" onClick={() => { skipZoomTap.current = false; openZoom(); }}>All 21 designs · Enlarge</button>
          <button type="button" onClick={() => select(1)}>See it in a room →</button>
        </> : <>
          <button type="button" onClick={() => select(0)}>All 21 designs</button>
          <span>{activeIndex + 1} / {media.length}</span>
          <button type="button" onClick={() => select(activeIndex + 1)}>Next →</button>
        </>}
      </div>}
    </figure>
    {hasChoices && <div className={styles.galleryNav}>
      {!isListing && stepButton(true)}
      <div className={styles.thumbnails} role="group" aria-label={hasVideo ? "Choose a photo or video" : "Choose a photo"} ref={strip}>
        {media.map((item, index) =>
          <button key={item.src} type="button" className={styles.thumbnail} onClick={() => select(index)}
            aria-label={`${"poster" in item ? "Video" : "Photo"} ${index + 1}: ${item.alt}`} aria-current={index === activeIndex ? "true" : undefined}
            tabIndex={index === activeIndex ? 0 : -1} onKeyDown={event => handleThumbnailKey(event, index)}>
            <Image src={item.thumbnail} alt="" width={128} height={128} sizes="64px" />
            {"poster" in item && <span className={listingStyles.playBadge} aria-hidden="true">▶</span>}
          </button>)}
      </div>
      {!isListing && stepButton(false)}
    </div>}
    {isListing && !isVideo && <dialog ref={zoomDialog} className={listingStyles.zoomDialog}
      aria-label={`Enlarged photo: ${active.caption || active.alt}`} onClose={() => setZoomOpen(false)}>
      <div className={listingStyles.zoomHeader}>
        <span>{active.caption || "Enlarged photo"}</span>
        <button type="button" onClick={() => zoomDialog.current?.close()}>Close</button>
      </div>
      {bundle && activeIndex === 0 && <p className={listingStyles.panHint}>Swipe sideways to see all 21 designs.</p>}
      {zoomOpen && <div className={listingStyles.zoomScroll} tabIndex={0} aria-label="Scroll to explore enlarged artwork" role="region">
        <Image src={active.src} alt={active.alt} width={1280} height={1280} sizes="1280px" />
      </div>}
    </dialog>}
  </section>;
}
