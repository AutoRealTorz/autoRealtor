import { favoriteIdsForSession } from "@/app/actions/favorites";
import { jsonError, publicJson } from "@/lib/http";
import { parseSearchQuery } from "@/lib/listings/search";
import { searchListings } from "@/lib/listings/query";
import { SEARCH_PAGE_HARD_CAP, SEARCH_PAGE_SIZE, clampTake } from "@/lib/pagination";
import { NextResponse } from "next/server";

export const revalidate = 30;

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const query = parseSearchQuery(Object.fromEntries(url.searchParams.entries()));
    const page = Math.max(1, Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1);
    const pageSize = clampTake(
      Number.parseInt(url.searchParams.get("pageSize") ?? String(SEARCH_PAGE_SIZE), 10),
      SEARCH_PAGE_SIZE,
      SEARCH_PAGE_HARD_CAP,
    );
    if (query.favoritesOnly) {
      query.favoriteIds = await favoriteIdsForSession();
      const result = await searchListings(query, { page, pageSize });
      return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
    }

    const result = await searchListings(query, { page, pageSize });
    return publicJson(result);
  } catch {
    return jsonError("Search is temporarily unavailable.", 500);
  }
}
