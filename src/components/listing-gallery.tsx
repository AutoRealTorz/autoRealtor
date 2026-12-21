"use client";

import { useState } from "react";
import { PhotoCarousel } from "@/components/photo-carousel";
import { PhotoLightbox } from "@/components/photo-lightbox";
import { ListingPhotoArt } from "@/components/listing-photo";
import type { ListingPhoto } from "@/lib/listings/types";

export function ListingGallery({ photos, propertyType }: { photos: ListingPhoto[]; propertyType: string }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);

  function openAt(photoIndex: number) {
    setIndex(photoIndex);
    setOpen(true);
  }

  return (
    <div className="min-w-0">
      <div className="overflow-hidden rounded-3xl border border-forest-900/10 bg-forest-800">
        <PhotoCarousel
          photos={photos}
          propertyType={propertyType}
          onOpen={openAt}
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
            onClick={() => openAt(photoIndex)}
            aria-label={`Open ${photo.label} · sample`}
            aria-pressed={photoIndex === index}
          >
            <div className="aspect-[4/3]">
              <ListingPhotoArt photo={photo} propertyType={propertyType} />
            </div>
          </button>
        ))}
      </div>
      <PhotoLightbox
        photos={photos}
        propertyType={propertyType}
        index={index}
        open={open}
        onClose={() => setOpen(false)}
        onIndexChange={setIndex}
      />
    </div>
  );
}
