import { formatDaysOnMarket } from "@/lib/format";
import { formatPricePerSqft, listingInsights } from "@/lib/listing-insights";
import type { PriceEvent } from "@/lib/listings/types";

export function PropertyInsightBadges({
  price,
  sqft,
  daysOnMarket,
  status,
  priceHistory,
  compact = false,
}: {
  price: number;
  sqft: number;
  daysOnMarket: number;
  status?: string;
  priceHistory?: PriceEvent[];
  compact?: boolean;
}) {
  const insights = listingInsights({ price, sqft, daysOnMarket, status, priceHistory });
  const perSqft = formatPricePerSqft(price, sqft);

  return (
    <ul className={`flex flex-wrap gap-1.5 ${compact ? "" : "mt-3"}`} aria-label="Property insights">
      {insights.isNewListing ? (
        <li className="rounded-full bg-[#152C22] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#EFC794]">
          New listing
        </li>
      ) : null}
      {insights.priceDrop.dropped ? (
        <li className="rounded-full bg-[#EFC794] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#152C22]">
          Price drop {insights.priceDrop.percent}%
        </li>
      ) : null}
      <li className="rounded-full bg-forest-900/8 px-2.5 py-1 text-[11px] font-semibold text-forest-900">
        {formatDaysOnMarket(daysOnMarket)}
      </li>
      {perSqft ? (
        <li className="rounded-full bg-forest-900/8 px-2.5 py-1 text-[11px] font-semibold text-forest-900">{perSqft}</li>
      ) : null}
    </ul>
  );
}
