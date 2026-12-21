import { NextResponse } from "next/server";
import { favoriteIdsForSession } from "@/app/actions/favorites";
import { jsonError, publicJson } from "@/lib/http";
import { parseSearchQuery } from "@/lib/listings/search";
import { searchListingPins } from "@/lib/listings/query";
import { PIN_HARD_CAP, clampTake } from "@/lib/pagination";

export const revalidate = 30;

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const query = parseSearchQuery(Object.fromEntries(url.searchParams.entries()));
    const cap = clampTake(Number.parseInt(url.searchParams.get("cap") ?? String(PIN_HARD_CAP), 10), PIN_HARD_CAP, PIN_HARD_CAP);
    if (query.favoritesOnly) {
      query.favoriteIds = await favoriteIdsForSession();
      const result = await searchListingPins(query, { cap });
      return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
    }
    const result = await searchListingPins(query, { cap });
    return publicJson(result);
  } catch {
    return jsonError("Map pins are temporarily unavailable.", 500);
  }
}
