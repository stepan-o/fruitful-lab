"use client";

import Image from "next/image";
import { useRef, useState, type KeyboardEvent } from "react";
import styles from "./Shop.module.css";

type ProductPhoto = {
  src: string;
  alt: string;
  thumbnail: string;
  caption?: string;
  crop?: string;
};

export function ProductGallery({ photos }: { photos: readonly ProductPhoto[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  const activePhoto = photos[activeIndex];
  if (!activePhoto) return null;

  function select(index: number, moveFocus = false) {
    const next = (index + photos.length) % photos.length;
    setActiveIndex(next);
    const rail = strip.current;
    const button = rail?.children[next] as HTMLButtonElement | undefined;
    if (!rail || !button) return;
    if (moveFocus) button.focus({ preventScroll: true });
    // Keep the selected thumbnail visible without moving the surrounding page.
    const left = button.offsetLeft;
    const right = left + button.offsetWidth;
    if (left < rail.scrollLeft) rail.scrollLeft = left;
    else if (right > rail.scrollLeft + rail.clientWidth) rail.scrollLeft = right - rail.clientWidth;
  }

  function handleThumbnailKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const destinations: Record<string, number> = {
      ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: photos.length - 1,
    };
    if (!(event.key in destinations)) return;
    event.preventDefault();
    select(destinations[event.key], true);
  }

  return <section className={styles.gallery} aria-label="Product photos">
    <figure className={styles.galleryFigure}>
      <div className={styles.photoStage}>
        <div className={activePhoto.crop === "overview" ? styles.overviewCrop : styles.photoFrame}>
          <Image src={activePhoto.src} alt={activePhoto.alt} width={1280} height={1280} preload={activeIndex === 0}
            sizes="(max-width: 760px) calc(100vw - 40px), (max-width: 1280px) 48vw, 576px" />
        </div>
      </div>
      <figcaption className={styles.photoCaption} role={photos.length > 1 ? "status" : undefined} aria-live="polite" aria-atomic="true">
        {photos.length > 1 && <span>Photo {activeIndex + 1} of {photos.length}</span>}
        {activePhoto.caption && <span>{activePhoto.caption}</span>}
      </figcaption>
    </figure>
    {photos.length > 1 && <div className={styles.galleryNav}>
      <button type="button" className={styles.galleryStep} aria-label="Previous photo" onClick={() => select(activeIndex - 1)}>←</button>
      <div className={styles.thumbnails} role="group" aria-label="Choose a photo" ref={strip}>
        {photos.map((photo, index) =>
          <button key={photo.src} type="button" className={styles.thumbnail} onClick={() => select(index)}
            aria-label={`Photo ${index + 1}: ${photo.alt}`} aria-current={index === activeIndex ? "true" : undefined}
            tabIndex={index === activeIndex ? 0 : -1} onKeyDown={event => handleThumbnailKey(event, index)}>
            <Image src={photo.thumbnail} alt="" width={128} height={128} sizes="52px" />
          </button>)}
      </div>
      <button type="button" className={styles.galleryStep} aria-label="Next photo" onClick={() => select(activeIndex + 1)}>→</button>
    </div>}
  </section>;
}
