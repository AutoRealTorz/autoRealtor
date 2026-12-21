"use client";

import { useCallback, useRef, useState } from "react";
import { PhotoCarousel } from "@/components/photo-carousel";
import { ListingPhotoArt } from "@/components/listing-photo";
import { useDialogFocus } from "@/lib/use-dialog";
import type { ListingPhoto } from "@/lib/listings/types";

export function ListingGallery({ photos, propertyType }: { photos: ListingPhoto[]; propertyType: string }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);

  useDialogFocus({ open, containerRef: dialogRef, onClose: close });

  return (
    <div className="min-w-0">
      <div className="overflow-hidden rounded-3xl border border-forest-900/10 bg-forest-800">
        <PhotoCarousel
          photos={photos}
          propertyType={propertyType}
          onOpen={(photoIndex) => {
            setIndex(photoIndex);
            setOpen(true);
          }}
          label="Listing gallery"
          priority
        />
      </div>
      <div className="mt-3 hidden grid-cols-5 gap-2 lg:grid">
        {photos.map((photo, photoIndex) => (
          <button
            key={photo.id}
            type="button"
            className={`min-h-11 overflow-hidden rounded-xl border ${photoIndex === index ? "border-gold-500" : "border-forest-900/10"}`}
            onClick={() => setIndex(photoIndex)}
            aria-label={`Show ${photo.label} · sample`}
            aria-pressed={photoIndex === index}
          >
            <div className="aspect-[4/3]">
              <ListingPhotoArt photo={photo} propertyType={propertyType} />
            </div>
          </button>
        ))}
      </div>
      {open ? (
        <div
          ref={dialogRef}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-forest-950/90 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="listing-lightbox-title"
          tabIndex={-1}
        >
          <h2 id="listing-lightbox-title" className="sr-only">
            Full screen listing photos
          </h2>
          <button
            className="absolute right-4 top-[calc(1rem+env(safe-area-inset-top))] inline-flex min-h-11 items-center rounded-full bg-cream px-4 py-2 text-sm font-semibold"
            type="button"
            onClick={close}
            data-dialog-initial-focus
          >
            Close
          </button>
          <div className="w-full max-w-5xl overflow-hidden rounded-3xl">
            <PhotoCarousel photos={photos} propertyType={propertyType} label="Full screen gallery" priority />
          </div>
        </div>
      ) : null}
    </div>
  );
}
