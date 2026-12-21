"use client";

import Link from "next/link";
import { FavoriteButton } from "@/components/favorite-button";
import { PhotoCarousel } from "@/components/photo-carousel";
import { PropertyInsightBadges } from "@/components/property-insight-badges";
import { estimateCashback } from "@/lib/cashback";
import { CASHBACK_CARD_NOTE } from "@/lib/copy";
import { formatCad, formatCount, listingPlaceLabel } from "@/lib/format";
import type { ListingSummary } from "@/lib/listings/types";

export type ListingCardData = Pick<
  ListingSummary,
  | "id"
  | "slug"
  | "address"
  | "neighbourhood"
  | "city"
  | "price"
  | "beds"
  | "baths"
  | "sqft"
  | "propertyType"
  | "fakeMlsNumber"
  | "sellerBrokerage"
  | "status"
  | "photos"
  | "daysOnMarket"
  | "priceHistory"
>;

export function ListingCard({
  listing,
  saved = false,
  signedIn = false,
  active = false,
  onHover,
  headingLevel = 2,
  priority = false,
}: {
  listing: ListingCardData;
  saved?: boolean;
  signedIn?: boolean;
  active?: boolean;
  onHover?: (id: string | null) => void;
  headingLevel?: 2 | 3;
  priority?: boolean;
}) {
  const Heading = headingLevel === 3 ? "h3" : "h2";
  const cashback = estimateCashback(listing.price).cashback;
  return (
    <article
      tabIndex={-1}
      className={`group flex h-full min-w-0 flex-col overflow-hidden rounded-3xl border bg-white outline-none transition ${
        active ? "border-[#EFC794] shadow-[0_16px_40px_-28px_rgba(7,21,16,0.8)] ring-2 ring-[#EFC794]" : "border-forest-900/10 hover:-translate-y-0.5 hover:border-gold-500"
      }`}
      onMouseEnter={() => onHover?.(listing.id)}
      onMouseLeave={() => onHover?.(null)}
      onFocus={() => onHover?.(listing.id)}
    >
      <div className="relative overflow-hidden bg-forest-800">
        <PhotoCarousel
          photos={listing.photos}
          propertyType={listing.propertyType}
          href={`/listings/${listing.slug}`}
          label={`${listing.address} photos`}
          aspectClass="aspect-[16/9] sm:aspect-[16/10]"
          priority={priority}
          lazy={!priority}
        />
        <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-gold-400 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-forest-950">
          {listing.status === "ACTIVE" ? "Sample" : listing.status}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="min-w-0 text-xs font-semibold uppercase tracking-[0.16em] text-gold-700">
            {listingPlaceLabel(listing.neighbourhood, listing.city)}
          </p>
          <FavoriteButton listingId={listing.id} initialSaved={saved} signedIn={signedIn} />
        </div>
        <Link href={`/listings/${listing.slug}`}>
          <Heading className="mt-2 font-serif text-2xl leading-tight tracking-tight text-forest-950 group-hover:text-forest-700">{listing.address}</Heading>
        </Link>
        <p className="mt-3 font-serif text-3xl text-forest-800">{formatCad(listing.price)}</p>
        <p className="mt-2 text-sm text-muted">
          {formatCount(listing.beds)} bd · {formatCount(listing.baths)} ba · {listing.sqft.toLocaleString("en-CA")} sq ft · {listing.propertyType}
        </p>
        <PropertyInsightBadges
          price={listing.price}
          sqft={listing.sqft}
          daysOnMarket={listing.daysOnMarket}
          status={listing.status}
          priceHistory={listing.priceHistory}
          compact
        />
        <p className="mt-3 text-sm font-medium text-forest-800">
          Est. cashback {formatCad(cashback)}
          {" · "}
          <Link className="inline-flex min-h-11 items-center underline-offset-2 hover:underline" href="/cashback/terms">
            terms
          </Link>
        </p>
        <p className="text-xs text-muted">{CASHBACK_CARD_NOTE}</p>
        <p className="mt-3 text-sm text-forest-900">{listing.sellerBrokerage}</p>
        <p className="mt-auto break-all pt-4 font-mono text-xs text-muted">Sample ID {listing.fakeMlsNumber}</p>
      </div>
    </article>
  );
}
