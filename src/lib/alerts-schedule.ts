import type { AlertFrequency } from "@/lib/alerts";

export function alertCooldownMs(frequency: string): number {
  if (frequency === "INSTANT") return 0;
  if (frequency === "WEEKLY") return 7 * 24 * 60 * 60 * 1000;
  return 24 * 60 * 60 * 1000;
}

export function alertRunDue(frequency: string, lastRunAt: Date | null, now: Date = new Date()): boolean {
  if (!lastRunAt) return true;
  return now.getTime() - lastRunAt.getTime() >= alertCooldownMs(frequency);
}

export function alertDedupeKey(listingId: string, kind: string, price: number): string {
  return `${listingId}:${kind}:${price}`;
}

export function parseLastPrices(raw: string | null | undefined): Record<string, number> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    const prices: Record<string, number> = {};
    for (const [id, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === "number" && Number.isFinite(value)) prices[id] = value;
    }
    return prices;
  } catch {
    return {};
  }
}

export function snapshotPrices(
  previous: Record<string, number>,
  listings: { id: string; price: number }[],
): Record<string, number> {
  const next = { ...previous };
  for (const listing of listings) {
    next[listing.id] = listing.price;
  }
  return next;
}

export type { AlertFrequency };
