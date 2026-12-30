"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { BottomSheet } from "@/components/bottom-sheet";
import { ListingCard } from "@/components/listing-card";
import { MapPreviewCard } from "@/components/map-preview-card";
import { DesktopSearchFilters, SearchFilterFields, type SearchFilterValues } from "@/components/search-filters";
import { SearchMap } from "@/components/search-map";
import { ListingGridSkeleton } from "@/components/skeletons";
import { readLocalFavorites } from "@/components/favorite-button";
import { EmptyState, btnGhost, btnPrimary, inputClass } from "@/components/ui";
import { SAMPLE_DATA_NOTE } from "@/lib/copy";
import { countActiveFilters, pinPreviewBounds } from "@/lib/mobile-ux";
import type { ListingSummary, SortOption } from "@/lib/listings/types";
import type { MapBounds } from "@/components/listing-map";
import type { MapPin } from "@/lib/map-cluster";

type SearchResponse = {
  listings: ListingSummary[];
  total: number;
  page: number;
  pageSize: number;
  truncated: boolean;
};

const EMPTY_FILTERS: SearchFilterValues = {
  q: "",
  city: "",
  neighbourhood: "",
  minPrice: "",
  maxPrice: "",
  minBeds: "",
  minBaths: "",
  propertyType: "",
  status: "ACTIVE",
  minSqft: "",
  maxDaysOnMarket: "",
  sort: "newest",
  favoritesOnly: false,
  followMap: true,
};

export function SearchExperience() {
  const [filters, setFilters] = useState<SearchFilterValues>(EMPTY_FILTERS);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [fetchedPreview, setFetchedPreview] = useState<ListingSummary | null>(null);
  const [bounds, setBounds] = useState<MapBounds | null>(null);
  const [page, setPage] = useState(1);
  const [pageQuery, setPageQuery] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [listings, setListings] = useState<ListingSummary[]>([]);
  const [pins, setPins] = useState<MapPin[]>([]);
  const [total, setTotal] = useState(0);
  const [truncated, setTruncated] = useState(false);
  const [loading, setLoading] = useState(true);
  const savedPhoneView = useSyncExternalStore(subscribePhoneListingsView, readPhoneListingsViewRaw, emptyPhoneListingsView);
  const restoredPhoneView = parsePhoneListingsView(savedPhoneView);
  const [paneOverride, setPaneOverride] = useState<"map" | "list" | null>(null);
  const mobilePane = paneOverride ?? (restoredPhoneView?.pane === "list" ? "list" : "map");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const restoredListScroll = useRef<number | null>(null);
  const lastListScrollY = useRef(0);
  const localSaved = useSyncExternalStore(subscribeFavorites, readLocalFavorites, emptyFavorites);
  const favoriteIds = signedIn ? savedIds : localSaved;
  const activeFilterCount = countActiveFilters(filters);

  const patchFilters = useCallback((patch: Partial<SearchFilterValues>) => {
    setFilters((current) => ({ ...current, ...patch }));
  }, []);

  const handleBounds = useCallback((next: MapBounds) => {
    setBounds((current) => {
      if (
        current &&
        current.north === next.north &&
        current.south === next.south &&
        current.east === next.east &&
        current.west === next.west
      ) {
        return current;
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (restoredPhoneView?.pane !== "list" || paneOverride) return;
    restoredListScroll.current = restoredPhoneView.scrollY;
    lastListScrollY.current = restoredPhoneView.scrollY;
  }, [paneOverride, restoredPhoneView]);

  useEffect(() => {
    if (!isPhoneListingsLayout()) return;
    const save = () => {
      if (restoredListScroll.current != null) return;
      if (mobilePane === "list" && window.scrollY > 0) lastListScrollY.current = window.scrollY;
      const scrollY = mobilePane === "list" ? lastListScrollY.current : 0;
      writePhoneListingsView(mobilePane, scrollY);
    };
    save();
    window.addEventListener("scroll", save, { passive: true });
    window.addEventListener("pagehide", save);
    return () => {
      save();
      window.removeEventListener("scroll", save);
      window.removeEventListener("pagehide", save);
    };
  }, [mobilePane]);

  useEffect(() => {
    if (restoredListScroll.current == null || loading || mobilePane !== "list") return;
    const scrollY = restoredListScroll.current;
    const started = Date.now();
    let timer = 0;
    const apply = () => {
      window.scrollTo(0, scrollY);
      if (Math.abs(window.scrollY - scrollY) <= 2 || Date.now() - started > 800) {
        restoredListScroll.current = null;
        lastListScrollY.current = window.scrollY;
        writePhoneListingsView("list", window.scrollY);
        return;
      }
      timer = window.setTimeout(apply, 40);
    };
    apply();
    return () => window.clearTimeout(timer);
  }, [loading, mobilePane, listings.length]);

  useEffect(() => {
    fetch("/api/favorites", { cache: "no-store" })
      .then((response) => response.json())
      .then((body: { signedIn: boolean; ids: string[] }) => {
        setSignedIn(body.signedIn);
        setSavedIds(body.ids);
      })
      .catch(() => {
        setSignedIn(false);
        setSavedIds([]);
      });
  }, []);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (filters.q) params.set("q", filters.q);
    if (filters.city) params.set("city", filters.city);
    if (filters.neighbourhood) params.set("neighbourhood", filters.neighbourhood);
    if (filters.minPrice) params.set("minPrice", filters.minPrice);
    if (filters.maxPrice) params.set("maxPrice", filters.maxPrice);
    if (filters.minBeds) params.set("minBeds", filters.minBeds);
    if (filters.minBaths) params.set("minBaths", filters.minBaths);
    if (filters.propertyType) params.set("propertyType", filters.propertyType);
    if (filters.status) params.set("status", filters.status);
    if (filters.minSqft) params.set("minSqft", filters.minSqft);
    if (filters.maxDaysOnMarket) params.set("maxDaysOnMarket", filters.maxDaysOnMarket);
    params.set("sort", filters.sort);
    if (filters.favoritesOnly) {
      params.set("favorites", "1");
      params.set("favoriteIds", favoriteIds.join(","));
    }
    if (filters.followMap && bounds) {
      params.set("north", String(bounds.north));
      params.set("south", String(bounds.south));
      params.set("east", String(bounds.east));
      params.set("west", String(bounds.west));
    }
    return params.toString();
  }, [filters, favoriteIds, bounds]);

  if (pageQuery !== queryString) {
    setPageQuery(queryString);
    setPage(1);
  }

  useEffect(() => {
    const handle = window.setTimeout(() => {
      const searchParams = new URLSearchParams(queryString);
      searchParams.set("page", String(pageQuery === queryString ? page : 1));
      setLoading(true);
      Promise.all([
        fetch(`/api/listings/search?${searchParams.toString()}`).then((response) => response.json() as Promise<SearchResponse>),
        fetch(`/api/listings/pins?${queryString}`).then((response) => response.json() as Promise<{ pins: MapPin[] }>),
      ])
        .then(([search, pinResult]) => {
          setListings(search.listings ?? []);
          setTotal(search.total ?? 0);
          setTruncated(Boolean(search.truncated));
          setPins(pinResult.pins ?? []);
        })
        .catch(() => {
          setListings([]);
          setPins([]);
          setTotal(0);
        })
        .finally(() => setLoading(false));
    }, 180);
    return () => window.clearTimeout(handle);
  }, [queryString, page, pageQuery]);

  const localPreview = previewId ? (listings.find((listing) => listing.id === previewId) ?? null) : null;
  const previewListing = localPreview ?? (fetchedPreview?.id === previewId ? fetchedPreview : null);

  useEffect(() => {
    if (!previewId || localPreview) return;
    const pin = pins.find((item) => item.id === previewId);
    if (!pin) return;
    const params = new URLSearchParams(queryString);
    const around = pinPreviewBounds(pin.lat, pin.lng);
    params.set("north", String(around.north));
    params.set("south", String(around.south));
    params.set("east", String(around.east));
    params.set("west", String(around.west));
    params.set("pageSize", "5");
    let cancelled = false;
    fetch(`/api/listings/search?${params.toString()}`)
      .then((response) => response.json() as Promise<SearchResponse>)
      .then((body) => {
        if (!cancelled) {
          setFetchedPreview(body.listings.find((listing) => listing.id === previewId) ?? body.listings[0] ?? null);
        }
      })
      .catch(() => {
        if (!cancelled) setFetchedPreview(null);
      });
    return () => {
      cancelled = true;
    };
  }, [previewId, localPreview, pins, queryString]);

  function selectPin(id: string) {
    setSelectedId(id);
    if (window.matchMedia("(max-width: 1023px)").matches) {
      setPreviewId(id);
      setPaneOverride("map");
      return;
    }
    const card = document.getElementById(`listing-${id}`);
    const pane = document.getElementById("listing-results");
    if (card && pane) {
      const paneRect = pane.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();
      const offset = cardRect.top - paneRect.top - pane.clientHeight / 2 + cardRect.height / 2;
      pane.scrollBy({ top: offset, behavior: "smooth" });
      return;
    }
    setPreviewId(id);
  }

  function showMobilePane(next: "map" | "list") {
    if (next === "list") setPreviewId(null);
    setPaneOverride(next);
    if (isPhoneListingsLayout()) {
      lastListScrollY.current = 0;
      window.scrollTo(0, 0);
      writePhoneListingsView(next, 0);
    }
  }

  return (
    <div
      className={`search-shell flex flex-col ${
        mobilePane === "list" ? "max-lg:overflow-visible" : "min-h-0 flex-1 overflow-hidden"
      } lg:min-h-0 lg:flex-1 lg:overflow-hidden`}
      data-mobile-pane={mobilePane}
    >
      <h1 className="sr-only">Search sample homes</h1>
      <div className="sticky top-0 z-20 border-b border-forest-900/10 bg-paper px-3 py-2 lg:px-5 lg:py-3">
        <DesktopSearchFilters values={filters} onChange={patchFilters} signedIn={signedIn} />
        <div className="lg:hidden">
          <div className="flex items-center gap-2">
            <input
              className={inputClass}
              value={filters.q}
              onChange={(event) => patchFilters({ q: event.target.value })}
              placeholder="Search homes"
              aria-label="Search homes"
            />
            <button
              type="button"
              className="inline-flex min-h-11 min-w-[6.75rem] shrink-0 items-center justify-center rounded-full bg-forest-700 px-4 text-sm font-semibold text-cream"
              onClick={() => setFiltersOpen(true)}
              aria-expanded={filtersOpen}
              aria-controls="filter-drawer-title"
            >
              Filters{activeFilterCount ? ` · ${activeFilterCount}` : ""}
            </button>
          </div>
          <div className="relative mt-2">
          <div className="flex gap-2 overflow-x-auto overscroll-x-contain pb-1 pr-6 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <QuickPill active={filters.minBeds === "2"} onClick={() => patchFilters({ minBeds: filters.minBeds === "2" ? "" : "2" })}>
              2+ beds
            </QuickPill>
            <QuickPill active={filters.minBeds === "3"} onClick={() => patchFilters({ minBeds: filters.minBeds === "3" ? "" : "3" })}>
              3+ beds
            </QuickPill>
            <QuickPill
              active={filters.maxPrice === "600000"}
              onClick={() => patchFilters({ maxPrice: filters.maxPrice === "600000" ? "" : "600000" })}
            >
              Under $600k
            </QuickPill>
            <QuickPill
              active={filters.propertyType === "Condo"}
              onClick={() => patchFilters({ propertyType: filters.propertyType === "Condo" ? "" : "Condo" })}
            >
              Condo
            </QuickPill>
            <QuickPill
              active={filters.propertyType === "Detached"}
              onClick={() => patchFilters({ propertyType: filters.propertyType === "Detached" ? "" : "Detached" })}
            >
              Detached
            </QuickPill>
            <QuickPill active={filters.favoritesOnly} onClick={() => patchFilters({ favoritesOnly: !filters.favoritesOnly })}>
              Saved
            </QuickPill>
            <label className="inline-flex min-h-11 shrink-0 items-center">
              <span className="sr-only">Sort</span>
              <select
                className="min-h-11 rounded-full border border-forest-900/15 bg-white px-3 text-sm text-forest-900"
                value={filters.sort}
                onChange={(event) => patchFilters({ sort: event.target.value as SortOption })}
              >
                <option value="newest">Newest</option>
                <option value="price-asc">Price ↑</option>
                <option value="price-desc">Price ↓</option>
                <option value="beds-desc">Beds</option>
              </select>
            </label>
          </div>
          <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-paper to-transparent" aria-hidden />
          </div>
        </div>
      </div>
      <div className="search-split relative grid min-h-0 flex-1 lg:grid-cols-[1.05fr_0.95fr]">
        <div
          className={`min-h-0 ${
            mobilePane === "list" ? "max-lg:invisible max-lg:absolute max-lg:inset-0" : "h-full"
          } lg:relative lg:h-full`}
        >
          <SearchMap
            pins={pins}
            hoveredId={hoveredId}
            selectedId={selectedId}
            onHover={setHoveredId}
            onSelect={selectPin}
            onBounds={handleBounds}
            layoutKey={mobilePane}
          />
        </div>
        <div
          id="listing-results"
          className={`min-h-0 bg-paper px-4 py-4 ${
            mobilePane === "map" ? "max-lg:hidden" : "max-lg:overflow-visible"
          } overflow-y-auto`}
          onClickCapture={() => {
            if (!isPhoneListingsLayout() || mobilePane !== "list") return;
            lastListScrollY.current = window.scrollY;
            writePhoneListingsView("list", window.scrollY);
          }}
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm font-medium text-forest-800" aria-live="polite">
              {loading ? "Updating sample homes" : `${total} sample ${total === 1 ? "home" : "homes"}`}
              {truncated ? " · more results on the next page" : ""}
            </p>
            {filters.followMap ? <p className="text-xs text-muted">Filtered to the map area</p> : null}
          </div>
          {loading && listings.length === 0 ? (
            <div className="mt-4">
              <ListingGridSkeleton />
            </div>
          ) : (
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {listings.map((listing, listingIndex) => (
                <div key={listing.id} id={`listing-${listing.id}`}>
                  <ListingCard
                    listing={listing}
                    saved={favoriteIds.includes(listing.id)}
                    signedIn={signedIn}
                    active={listing.id === hoveredId || listing.id === selectedId}
                    onHover={setHoveredId}
                    priority={listingIndex < 2}
                  />
                </div>
              ))}
            </div>
          )}
          {listings.length === 0 && !loading ? (
            <div className="mt-6">
              <EmptyState
                title="No sample homes match"
                body="Clear a filter or widen the map area to see more of the demo board."
                action={
                  <button
                    className={btnPrimary}
                    type="button"
                    onClick={() => setFilters({ ...EMPTY_FILTERS, followMap: filters.followMap, sort: filters.sort })}
                  >
                    Clear filters
                  </button>
                }
              />
            </div>
          ) : null}
          {total > listings.length || page > 1 ? (
            <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
              {page > 1 ? (
                <button className={btnGhost} type="button" onClick={() => setPage(page - 1)}>
                  Previous
                </button>
              ) : null}
              <span className="inline-flex min-h-11 items-center text-forest-800">Page {page}</span>
              {truncated ? (
                <button className={btnGhost} type="button" onClick={() => setPage(page + 1)}>
                  Next
                </button>
              ) : null}
            </div>
          ) : null}
          <p className="mt-6 text-xs leading-relaxed text-muted">
            {SAMPLE_DATA_NOTE}{" "}
            <Link className="font-semibold underline-offset-4 hover:underline" href="/faq">
              Why sample data?
            </Link>
          </p>
        </div>
      </div>
      <div className="search-pane-toggle border-t border-forest-900/10 bg-paper px-3 py-2 lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-2 rounded-full bg-forest-950 p-1 shadow-lg">
          <button
            type="button"
            className={`min-h-11 rounded-full px-4 text-sm font-semibold ${mobilePane === "map" ? "bg-gold-400 text-forest-950" : "text-cream"}`}
            onClick={() => showMobilePane("map")}
            aria-pressed={mobilePane === "map"}
          >
            Map
          </button>
          <button
            type="button"
            className={`min-h-11 rounded-full px-4 text-sm font-semibold ${mobilePane === "list" ? "bg-gold-400 text-forest-950" : "text-cream"}`}
            onClick={() => showMobilePane("list")}
            aria-pressed={mobilePane === "list"}
          >
            List · {total}
          </button>
        </div>
      </div>
      <BottomSheet open={filtersOpen} title="Filters" onClose={() => setFiltersOpen(false)} labelledBy="filter-drawer-title"
        footer={
          <div className="flex gap-2">
            <button
              type="button"
              className={`${btnGhost} flex-1`}
              onClick={() => setFilters({ ...EMPTY_FILTERS, followMap: filters.followMap, sort: filters.sort })}
            >
              Clear all
            </button>
            <button
              type="button"
              className={`${btnPrimary} flex-1`}
              onClick={() => setFiltersOpen(false)}
            >
              Show homes{activeFilterCount ? ` · ${activeFilterCount}` : ""}
            </button>
          </div>
        }
      >
        <p className="mb-3 text-sm text-muted">
          {activeFilterCount === 0
            ? "Results update as you change filters."
            : `${activeFilterCount} active ${activeFilterCount === 1 ? "filter" : "filters"}. Results update as you change them.`}
        </p>
        <SearchFilterFields values={filters} onChange={patchFilters} signedIn={signedIn} />
      </BottomSheet>
      {previewId ? (
        <div className="fixed inset-x-0 bottom-[calc(var(--bottom-nav)+env(safe-area-inset-bottom)+4.25rem)] z-40 px-3 lg:bottom-6 lg:left-auto lg:right-6 lg:w-[24rem]">
          <div className="relative mx-auto max-w-md overflow-hidden rounded-3xl bg-white shadow-xl">
            <button
              type="button"
              className="absolute right-3 top-3 z-10 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-cream text-sm font-semibold text-forest-950"
              onClick={() => setPreviewId(null)}
            >
              Close
            </button>
            <MapPreviewCard
              listing={previewListing}
              saved={previewListing ? favoriteIds.includes(previewListing.id) : false}
              signedIn={signedIn}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function QuickPill({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-3 text-sm font-semibold ${
        active ? "bg-forest-700 text-cream" : "bg-white text-forest-800 ring-1 ring-forest-900/15"
      }`}
      onClick={onClick}
      aria-pressed={active}
    >
      {children}
    </button>
  );
}

const PHONE_LISTINGS_VIEW_KEY = "gondova-phone-listings-view";

function isPhoneListingsLayout() {
  return window.matchMedia("(max-width: 1023px)").matches;
}

function subscribePhoneListingsView() {
  return () => {};
}

function readPhoneListingsViewRaw() {
  try {
    return sessionStorage.getItem(PHONE_LISTINGS_VIEW_KEY) ?? "";
  } catch {
    return "";
  }
}

function emptyPhoneListingsView() {
  return "";
}

function parsePhoneListingsView(raw: string): { pane: "map" | "list"; scrollY: number } | null {
  if (!raw || typeof window === "undefined" || !isPhoneListingsLayout()) return null;
  try {
    const parsed = JSON.parse(raw) as { pane?: string; scrollY?: number };
    if (parsed.pane !== "map" && parsed.pane !== "list") return null;
    return { pane: parsed.pane, scrollY: Number(parsed.scrollY) || 0 };
  } catch {
    return null;
  }
}

function writePhoneListingsView(pane: "map" | "list", scrollY: number) {
  try {
    sessionStorage.setItem(PHONE_LISTINGS_VIEW_KEY, JSON.stringify({ pane, scrollY }));
  } catch {
    // Private-mode storage failures still leave the current view usable.
  }
}

function emptyFavorites() {
  return EMPTY_FAVORITES;
}

const EMPTY_FAVORITES: string[] = [];

function subscribeFavorites(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener("ar-favorites", onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener("ar-favorites", onStoreChange);
  };
}
