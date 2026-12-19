"use client";

import Link from "next/link";
import { FavoriteButton } from "@/components/favorite-button";
import { PhotoCarousel } from "@/components/photo-carousel";
import { ListingCardSkeleton } from "@/components/skeletons";
import { btnPrimary } from "@/components/ui";
import { estimateCashback } from "@/lib/cashback";
import { formatCad, formatCount } from "@/lib/format";
import type { ListingSummary } from "@/lib/listings/types";

export function MapPreviewCard({
  listing,
  saved,
  signedIn,
}: {
  listing: ListingSummary | null;
  saved: boolean;
  signedIn: boolean;
}) {
  if (!listing) return <ListingCardSkeleton />;
  const cashback = estimateCashback(listing.price).cashback;
  return (
    <article className="overflow-hidden rounded-3xl border border-forest-900/10 bg-white">
      <PhotoCarousel photos={listing.photos} propertyType={listing.propertyType} href={`/listings/${listing.slug}`} aspectClass="aspect-[16/9]" />
      <div className="p-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-700">
              {listing.neighbourhood} · {listing.city}
            </p>
            <h3 className="mt-1 font-serif text-2xl text-forest-950">{listing.address}</h3>
          </div>
          <FavoriteButton listingId={listing.id} initialSaved={saved} signedIn={signedIn} />
        </div>
        <p className="mt-2 font-serif text-3xl text-forest-800">{formatCad(listing.price)}</p>
        <p className="mt-1 text-sm text-muted">
          {formatCount(listing.beds)} bd · {formatCount(listing.baths)} ba · {listing.sqft.toLocaleString("en-CA")} sq ft
        </p>
        <p className="mt-2 text-sm font-medium text-forest-800">Est. cashback {formatCad(cashback)}</p>
        <Link className={`${btnPrimary} mt-4 w-full`} href={`/listings/${listing.slug}`}>
          View this home
        </Link>
      </div>
    </article>
  );
}
