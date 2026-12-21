"use client";

import Link from "next/link";
import { useCallback, useRef, useState, type KeyboardEvent } from "react";
import { ListingPhotoArt } from "@/components/listing-photo";
import { carouselIndexFromScroll, nearbySlideIndexes } from "@/lib/mobile-ux";
import type { ListingPhoto } from "@/lib/listings/types";

export function PhotoCarousel({
  photos,
  propertyType,
  href,
  onOpen,
  className = "",
  aspectClass = "aspect-[16/10]",
  label,
  priority = false,
  lazy = false,
}: {
  photos: ListingPhoto[];
  propertyType: string;
  href?: string;
  onOpen?: (index: number) => void;
  className?: string;
  aspectClass?: string;
  label?: string;
  priority?: boolean;
  lazy?: boolean;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const slides = photos.length > 0 ? photos : [{ id: "fallback", label: "Sample", tone: "#143528" }];
  const visible = new Set(nearbySlideIndexes(index, slides.length, 1));

  const syncIndex = useCallback(() => {
    const node = scrollerRef.current;
    if (!node) return;
    setIndex(carouselIndexFromScroll(node.scrollLeft, node.clientWidth, slides.length));
  }, [slides.length]);

  function goTo(next: number) {
    const node = scrollerRef.current;
    if (!node) return;
    const clamped = Math.min(slides.length - 1, Math.max(0, next));
    node.scrollTo({ left: clamped * node.clientWidth, behavior: "smooth" });
    setIndex(clamped);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(index + 1);
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(index - 1);
    }
  }

  return (
    <div className={`relative overflow-hidden bg-forest-800 ${className}`}>
      <div
        ref={scrollerRef}
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-smooth [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ touchAction: "pan-x" }}
        onScroll={syncIndex}
        onKeyDown={onKeyDown}
        tabIndex={0}
        aria-roledescription="carousel"
        aria-label={label ?? "Listing photos"}
      >
        {slides.map((photo, photoIndex) => {
          const showArt = (!lazy || photoIndex === 0 || visible.has(photoIndex)) && (priority || visible.has(photoIndex) || photoIndex === 0);
          const art = showArt ? (
            <ListingPhotoArt photo={photo} propertyType={propertyType} priority={priority && photoIndex === 0} />
          ) : (
            <div className="h-full w-full bg-forest-800" aria-hidden />
          );
          const frame = <div className={`${aspectClass} w-full`}>{art}</div>;
          return (
            <div key={photo.id} className="w-full shrink-0 snap-center snap-always">
              {href ? (
                <Link href={href} className="block" aria-label={`${photo.label} · sample`}>
                  {frame}
                </Link>
              ) : onOpen ? (
                <button type="button" className="block w-full" onClick={() => onOpen(photoIndex)} aria-label={`Open ${photo.label} · sample`}>
                  {frame}
                </button>
              ) : (
                frame
              )}
            </div>
          );
        })}
      </div>
      {slides.length > 1 ? (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center gap-1.5">
            {slides.map((photo, photoIndex) => (
              <span
                key={photo.id}
                className={`h-1.5 rounded-full transition ${photoIndex === index ? "w-4 bg-gold-300" : "w-1.5 bg-cream/70"}`}
              />
            ))}
          </div>
          <div className="sr-only" aria-live="polite">
            Photo {index + 1} of {slides.length}
          </div>
          <button
            type="button"
            className="absolute left-2 top-1/2 inline-flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-full bg-forest-950/70 text-cream"
            onClick={() => goTo(index - 1)}
            aria-label="Previous photo"
          >
            ‹
          </button>
          <button
            type="button"
            className="absolute right-2 top-1/2 inline-flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-full bg-forest-950/70 text-cream"
            onClick={() => goTo(index + 1)}
            aria-label="Next photo"
          >
            ›
          </button>
        </>
      ) : null}
    </div>
  );
}
