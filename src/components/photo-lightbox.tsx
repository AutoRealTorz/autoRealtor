"use client";

import { useCallback, useEffect, useRef } from "react";
import { ListingPhotoArt } from "@/components/listing-photo";
import type { ListingPhoto } from "@/lib/listings/types";

export function PhotoLightbox({
  photos,
  propertyType,
  index,
  open,
  onClose,
  onIndexChange,
}: {
  photos: ListingPhoto[];
  propertyType: string;
  index: number;
  open: boolean;
  onClose: () => void;
  onIndexChange: (index: number) => void;
}) {
  const touchStartX = useRef<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const count = photos.length;
  const photo = photos[index] ?? photos[0];

  const go = useCallback(
    (next: number) => {
      if (count === 0) return;
      onIndexChange((next + count) % count);
    },
    [count, onIndexChange],
  );

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        go(index + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        go(index - 1);
      }
    }

    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, index, go, onClose]);

  if (!open || !photo) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#152C22]/95 text-cream"
      role="dialog"
      aria-modal="true"
      aria-label="Listing photo gallery"
      onTouchStart={(event) => {
        touchStartX.current = event.changedTouches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        const start = touchStartX.current;
        const end = event.changedTouches[0]?.clientX;
        touchStartX.current = null;
        if (start === null || end === undefined) return;
        const delta = end - start;
        if (Math.abs(delta) < 40) return;
        go(delta < 0 ? index + 1 : index - 1);
      }}
    >
      <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-[calc(0.75rem+env(safe-area-inset-top))]">
        <p className="text-sm font-semibold text-[#EFC794]" aria-live="polite">
          {index + 1} / {count}
        </p>
        <p className="min-w-0 truncate text-sm text-cream/80">{photo.label}</p>
        <button
          ref={closeRef}
          type="button"
          className="inline-flex min-h-11 items-center rounded-full bg-[#EFC794] px-4 text-sm font-semibold text-[#152C22]"
          onClick={onClose}
        >
          Close
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4">
        {count > 1 ? (
          <button
            type="button"
            className="absolute left-3 top-1/2 z-10 inline-flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-2xl text-cream"
            onClick={() => go(index - 1)}
            aria-label="Previous photo"
          >
            ‹
          </button>
        ) : null}
        <div className="h-full max-h-[min(72dvh,52rem)] w-full max-w-6xl overflow-hidden rounded-3xl bg-forest-900">
          <ListingPhotoArt photo={photo} propertyType={propertyType} />
        </div>
        {count > 1 ? (
          <button
            type="button"
            className="absolute right-3 top-1/2 z-10 inline-flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-2xl text-cream"
            onClick={() => go(index + 1)}
            aria-label="Next photo"
          >
            ›
          </button>
        ) : null}
      </div>
      <div className="flex gap-2 overflow-x-auto px-4 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        {photos.map((item, photoIndex) => (
          <button
            key={item.id}
            type="button"
            className={`h-16 w-20 shrink-0 overflow-hidden rounded-xl border ${
              photoIndex === index ? "border-[#EFC794]" : "border-white/15"
            }`}
            onClick={() => onIndexChange(photoIndex)}
            aria-label={`Show ${item.label}`}
            aria-current={photoIndex === index}
          >
            <ListingPhotoArt photo={item} propertyType={propertyType} />
          </button>
        ))}
      </div>
    </div>
  );
}
