import Link from "next/link";
import { HomeMark } from "@/components/marks";
import { estimateCashback } from "@/lib/cashback";
import { formatCad, formatCount } from "@/lib/format";

export type ListingCardData = {
  slug: string;
  address: string;
  neighbourhood: string;
  city: string;
  price: number;
  beds: number;
  baths: number;
  sqft: number;
  propertyType: string;
  fakeMlsNumber: string;
};

export function ListingCard({ listing }: { listing: ListingCardData }) {
  const cashback = estimateCashback(listing.price).cashback;
  return (
    <Link
      href={`/listings/${listing.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-forest-900/10 bg-white transition hover:-translate-y-0.5 hover:border-gold-500"
    >
      <div className="relative overflow-hidden bg-forest-800">
        <HomeMark type={listing.propertyType} />
        <span className="absolute left-3 top-3 rounded-full bg-gold-400 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-forest-950">
          Sample
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-700">
          {listing.neighbourhood} · {listing.city}
        </p>
        <h2 className="mt-2 font-serif text-2xl tracking-tight text-forest-950 group-hover:text-forest-700">
          {listing.address}
        </h2>
        <p className="mt-3 font-serif text-3xl text-forest-800">{formatCad(listing.price)}</p>
        <p className="mt-2 text-sm text-muted">
          {formatCount(listing.beds)} bd · {formatCount(listing.baths)} ba · {listing.sqft.toLocaleString("en-CA")} sq ft ·{" "}
          {listing.propertyType}
        </p>
        <p className="mt-4 text-sm font-medium text-forest-800">Est. cashback {formatCad(cashback)}</p>
        <p className="mt-auto pt-4 font-mono text-xs text-muted">{listing.fakeMlsNumber}</p>
      </div>
    </Link>
  );
}
