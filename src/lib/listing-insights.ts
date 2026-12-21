import type { PriceEvent } from "@/lib/listings/types";

export const NEW_LISTING_MAX_DOM = 7;

export type ListingInsightInput = {
  price: number;
  sqft: number;
  daysOnMarket: number;
  status?: string;
  priceHistory?: PriceEvent[];
};

export type PriceDropInsight = {
  dropped: boolean;
  originalPrice: number;
  currentPrice: number;
  amount: number;
  percent: number;
};

export type ListingInsights = {
  daysOnMarket: number;
  pricePerSqft: number | null;
  isNewListing: boolean;
  priceDrop: PriceDropInsight;
};

export type TimelineEvent = {
  date: string;
  event: string;
  price: number;
  delta: number | null;
};

function roundCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function pricePerSqft(price: number, sqft: number): number | null {
  if (!Number.isFinite(price) || !Number.isFinite(sqft) || sqft <= 0) return null;
  return Math.round(price / sqft);
}

export function originalListPrice(price: number, history: PriceEvent[] | undefined): number {
  if (!history || history.length === 0) return price;
  const listed = history.find((event) => /list/i.test(event.event));
  return listed?.price ?? history[0]?.price ?? price;
}

export function priceDropInsight(price: number, history: PriceEvent[] | undefined): PriceDropInsight {
  const originalPrice = originalListPrice(price, history);
  const amount = Math.max(0, originalPrice - price);
  return {
    dropped: amount > 0,
    originalPrice,
    currentPrice: price,
    amount,
    percent: originalPrice > 0 ? roundCents((amount / originalPrice) * 100) : 0,
  };
}

export function listingInsights(input: ListingInsightInput): ListingInsights {
  return {
    daysOnMarket: input.daysOnMarket,
    pricePerSqft: pricePerSqft(input.price, input.sqft),
    isNewListing: input.daysOnMarket <= NEW_LISTING_MAX_DOM && (input.status ?? "ACTIVE") === "ACTIVE",
    priceDrop: priceDropInsight(input.price, input.priceHistory),
  };
}

export function priceTimeline(history: PriceEvent[] | undefined, currentPrice: number): TimelineEvent[] {
  const events = [...(history ?? [])].sort((a, b) => a.date.localeCompare(b.date));
  if (events.length === 0) {
    return [{ date: "", event: "Asking price", price: currentPrice, delta: null }];
  }
  return events.map((event, index) => {
    const previous = index > 0 ? events[index - 1]!.price : null;
    return {
      date: event.date,
      event: event.event,
      price: event.price,
      delta: previous === null ? null : event.price - previous,
    };
  });
}

export function formatPricePerSqft(price: number, sqft: number): string | null {
  const value = pricePerSqft(price, sqft);
  if (value === null) return null;
  return `$${value.toLocaleString("en-CA")}/sq ft`;
}
