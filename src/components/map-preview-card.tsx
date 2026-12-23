"use client";

import Link from "next/link";
import { FavoriteButton } from "@/components/favorite-button";
import { PhotoCarousel } from "@/components/photo-carousel";
import { PropertyInsightBadges } from "@/components/property-insight-badges";
import { ListingCardSkeleton } from "@/components/skeletons";
import { btnPrimary } from "@/components/ui";
import { estimateCashback } from "@/lib/cashback";
import { CASHBACK_CARD_NOTE } from "@/lib/copy";
import { formatCad, formatCount, listingPlaceLabel } from "@/lib/format";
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
      <div className="grid grid-cols-[7.5rem_1fr] gap-3 p-3">
        <Link href={`/listings/${listing.slug}`} className="overflow-hidden rounded-2xl">
          <PhotoCarousel photos={listing.photos.slice(0, 1)} propertyType={listing.propertyType} aspectClass="aspect-square" />
        </Link>
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-2 pr-16">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-700">
              {listingPlaceLabel(listing.neighbourhood, listing.city)}
            </p>
            <FavoriteButton listingId={listing.id} initialSaved={saved} signedIn={signedIn} />
          </div>
          <h2 className="mt-1 font-serif text-xl leading-tight text-forest-950">{listing.address}</h2>
          <p className="mt-1 font-serif text-2xl text-forest-800">{formatCad(listing.price)}</p>
          <p className="mt-1 text-xs text-muted">
            {formatCount(listing.beds)} bd · {formatCount(listing.baths)} ba · {listing.sqft.toLocaleString("en-CA")} sq ft
          </p>
          <div className="mt-1">
            <PropertyInsightBadges
              price={listing.price}
              sqft={listing.sqft}
              daysOnMarket={listing.daysOnMarket}
              status={listing.status}
              priceHistory={listing.priceHistory}
              compact
            />
          </div>
          <p className="mt-1 text-xs font-medium text-forest-800">Est. cashback {formatCad(cashback)}</p>
          <p className="mt-1 text-[11px] leading-snug text-muted">{CASHBACK_CARD_NOTE}</p>
        </div>
      </div>
      <div className="px-3 pb-3">
        <Link className={`${btnPrimary} w-full`} href={`/listings/${listing.slug}`}>
          View this home
        </Link>
      </div>
    </article>
  );
}
