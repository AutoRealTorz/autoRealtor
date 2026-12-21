import { formatCad } from "@/lib/format";
import { priceTimeline } from "@/lib/listing-insights";
import type { PriceEvent } from "@/lib/listings/types";

export function PriceHistoryTimeline({
  history,
  currentPrice,
}: {
  history: PriceEvent[];
  currentPrice: number;
}) {
  const events = priceTimeline(history, currentPrice);

  return (
    <ol className="relative mt-5 space-y-0 border-l border-[#EFC794] pl-5">
      {events.map((event, index) => (
        <li key={`${event.date}-${event.event}-${index}`} className="relative pb-5 last:pb-0">
          <span className="absolute -left-[1.54rem] top-1.5 h-3 w-3 rounded-full border-2 border-[#152C22] bg-[#EFC794]" />
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-700">
            {event.date || "Current"} · {event.event}
          </p>
          <p className="mt-1 font-serif text-2xl text-forest-950">{formatCad(event.price)}</p>
          {event.delta !== null && event.delta !== 0 ? (
            <p className={`mt-1 text-sm font-medium ${event.delta < 0 ? "text-forest-700" : "text-gold-700"}`}>
              {event.delta < 0 ? "Reduced" : "Increased"} by {formatCad(Math.abs(event.delta))}
            </p>
          ) : null}
        </li>
      ))}
      <li className="relative">
        <span className="absolute -left-[1.54rem] top-1.5 h-3 w-3 rounded-full bg-[#152C22]" />
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-700">Current asking price</p>
        <p className="mt-1 font-serif text-2xl text-forest-950">{formatCad(currentPrice)}</p>
      </li>
    </ol>
  );
}
