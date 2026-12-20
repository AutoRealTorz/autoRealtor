import { jsonError, publicJson } from "@/lib/http";
import { parseSearchQuery } from "@/lib/listings/search";
import { searchListings } from "@/lib/listings/query";
import { SEARCH_PAGE_HARD_CAP, SEARCH_PAGE_SIZE, clampTake } from "@/lib/pagination";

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
    const favoriteIds = url.searchParams.get("favoriteIds");
    if (query.favoritesOnly && favoriteIds) {
      query.favoriteIds = favoriteIds.split(",").map((id) => id.trim()).filter(Boolean).slice(0, 200);
    }

    const result = await searchListings(query, { page, pageSize });
    return publicJson(result);
  } catch {
    return jsonError("Search is temporarily unavailable.", 500);
  }
}
