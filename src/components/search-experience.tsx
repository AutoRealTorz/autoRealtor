"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { ListingCard } from "@/components/listing-card";
import { SaveSearchForm } from "@/components/save-search-form";
import { SearchMap } from "@/components/search-map";
import { readLocalFavorites } from "@/components/favorite-button";
import { inputClass } from "@/components/ui";
import { COMMUNITIES, NEIGHBOURHOODS } from "@/lib/neighbourhoods";
import { IDX_DISCLAIMER } from "@/lib/copy";
import { PROPERTY_TYPES, SORT_OPTIONS, type ListingSummary, type SortOption } from "@/lib/listings/types";
import type { MapBounds } from "@/components/listing-map";
import type { MapPin } from "@/lib/map-cluster";

const SORT_LABEL: Record<SortOption, string> = {
  newest: "Newest",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  "beds-desc": "Most bedrooms",
  "sqft-desc": "Largest",
  "dom-asc": "Fewest days on market",
};

type SearchResponse = {
  listings: ListingSummary[];
  total: number;
  page: number;
  pageSize: number;
  truncated: boolean;
};

export function SearchExperience() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [city, setCity] = useState("");
  const [neighbourhood, setNeighbourhood] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minBeds, setMinBeds] = useState("");
  const [minBaths, setMinBaths] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [status, setStatus] = useState("ACTIVE");
  const [minSqft, setMinSqft] = useState("");
  const [maxDaysOnMarket, setMaxDaysOnMarket] = useState("");
  const [sort, setSort] = useState<SortOption>("newest");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [bounds, setBounds] = useState<MapBounds | null>(null);
  const [followMap, setFollowMap] = useState(true);
  const [page, setPage] = useState(1);
  const [pageQuery, setPageQuery] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [listings, setListings] = useState<ListingSummary[]>([]);
  const [pins, setPins] = useState<MapPin[]>([]);
  const [total, setTotal] = useState(0);
  const [truncated, setTruncated] = useState(false);
  const localSaved = useSyncExternalStore(subscribeFavorites, readLocalFavorites, emptyFavorites);
  const favoriteIds = signedIn ? savedIds : localSaved;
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
    if (q) params.set("q", q);
    if (city) params.set("city", city);
    if (neighbourhood) params.set("neighbourhood", neighbourhood);
    if (minPrice) params.set("minPrice", minPrice);
    if (maxPrice) params.set("maxPrice", maxPrice);
    if (minBeds) params.set("minBeds", minBeds);
    if (minBaths) params.set("minBaths", minBaths);
    if (propertyType) params.set("propertyType", propertyType);
    if (status) params.set("status", status);
    if (minSqft) params.set("minSqft", minSqft);
    if (maxDaysOnMarket) params.set("maxDaysOnMarket", maxDaysOnMarket);
    params.set("sort", sort);
    if (favoritesOnly) {
      params.set("favorites", "1");
      params.set("favoriteIds", favoriteIds.join(","));
    }
    if (followMap && bounds) {
      params.set("north", String(bounds.north));
      params.set("south", String(bounds.south));
      params.set("east", String(bounds.east));
      params.set("west", String(bounds.west));
    }
    return params.toString();
  }, [
    q,
    city,
    neighbourhood,
    minPrice,
    maxPrice,
    minBeds,
    minBaths,
    propertyType,
    status,
    minSqft,
    maxDaysOnMarket,
    sort,
    favoritesOnly,
    favoriteIds,
    followMap,
    bounds,
  ]);

  if (pageQuery !== queryString) {
    setPageQuery(queryString);
    setPage(1);
  }

  useEffect(() => {
    const handle = window.setTimeout(() => {
      const searchParams = new URLSearchParams(queryString);
      searchParams.set("page", String(pageQuery === queryString ? page : 1));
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
        });
    }, 180);
    return () => window.clearTimeout(handle);
  }, [queryString, page, pageQuery]);

  return (
    <div className="flex h-[calc(100dvh-8.5rem)] flex-col overflow-hidden">
      <div className="border-b border-forest-900/10 bg-paper px-4 py-3">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-end gap-2">
          <label className="min-w-48 flex-1">
            <span className="mb-1 block text-xs font-medium text-forest-900">Search</span>
            <input className={inputClass} value={q} onChange={(event) => setQ(event.target.value)} placeholder="Address, MLS, neighbourhood" />
          </label>
          <FilterSelect label="Community" value={city} onChange={setCity} options={COMMUNITIES} />
          <FilterSelect label="Neighbourhood" value={neighbourhood} onChange={setNeighbourhood} options={NEIGHBOURHOODS} />
          <FilterInput label="Min price" value={minPrice} onChange={setMinPrice} />
          <FilterInput label="Max price" value={maxPrice} onChange={setMaxPrice} />
          <FilterSelect label="Beds" value={minBeds} onChange={setMinBeds} options={["1", "2", "3", "4", "5"]} />
          <FilterSelect label="Baths" value={minBaths} onChange={setMinBaths} options={["1", "2", "3"]} />
          <FilterSelect label="Type" value={propertyType} onChange={setPropertyType} options={PROPERTY_TYPES} />
          <FilterSelect label="Status" value={status} onChange={setStatus} options={["ACTIVE", "PENDING", "CONDITIONAL", "SOLD"]} />
          <FilterInput label="Min sq ft" value={minSqft} onChange={setMinSqft} />
          <FilterInput label="Max DOM" value={maxDaysOnMarket} onChange={setMaxDaysOnMarket} />
          <label>
            <span className="mb-1 block text-xs font-medium text-forest-900">Sort</span>
            <select className={inputClass} value={sort} onChange={(event) => setSort(event.target.value as SortOption)}>
              {SORT_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {SORT_LABEL[option]}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 pb-2 text-sm text-forest-900">
            <input type="checkbox" checked={favoritesOnly} onChange={(event) => setFavoritesOnly(event.target.checked)} />
            Saved
          </label>
          <label className="flex items-center gap-2 pb-2 text-sm text-forest-900">
            <input type="checkbox" checked={followMap} onChange={(event) => setFollowMap(event.target.checked)} />
            Map area
          </label>
          <SaveSearchForm
            signedIn={signedIn}
            criteria={{ q, city, neighbourhood, minPrice, maxPrice, minBeds, minBaths, propertyType }}
          />
        </div>
      </div>
      <div className="grid min-h-0 flex-1 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="h-[42vh] min-h-0 lg:h-full">
          <SearchMap
            pins={pins}
            hoveredId={hoveredId}
            selectedId={selectedId}
            onHover={setHoveredId}
            onSelect={(id) => {
              setSelectedId(id);
              const card = document.getElementById(`listing-${id}`);
              if (card) {
                card.scrollIntoView({ behavior: "smooth", block: "nearest" });
                return;
              }
              const pin = pins.find((item) => item.id === id);
              if (pin) router.push(`/listings/${pin.slug}`);
            }}
            onBounds={handleBounds}
          />
        </div>
        <div className="min-h-0 overflow-y-auto bg-cream px-4 py-4">
          <p className="text-sm text-forest-800">
            {total} sample {total === 1 ? "home" : "homes"}
            {truncated ? " · more results on the next page" : ""}
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {listings.map((listing) => (
              <div key={listing.id} id={`listing-${listing.id}`}>
                <ListingCard
                  listing={listing}
                  saved={favoriteIds.includes(listing.id)}
                  signedIn={signedIn}
                  active={listing.id === hoveredId || listing.id === selectedId}
                  onHover={setHoveredId}
                />
              </div>
            ))}
          </div>
          {listings.length === 0 ? <p className="mt-8 text-sm text-muted">No sample homes match those filters.</p> : null}
          {total > listings.length || page > 1 ? (
            <div className="mt-4 flex gap-3 text-sm">
              {page > 1 ? (
                <button className="font-semibold text-forest-800 underline-offset-4 hover:underline" type="button" onClick={() => setPage(page - 1)}>
                  Previous
                </button>
              ) : null}
              <span>Page {page}</span>
              {truncated ? (
                <button className="font-semibold text-forest-800 underline-offset-4 hover:underline" type="button" onClick={() => setPage(page + 1)}>
                  Next
                </button>
              ) : null}
            </div>
          ) : null}
          <p className="mt-6 text-xs leading-relaxed text-muted">{IDX_DISCLAIMER}</p>
        </div>
      </div>
    </div>
  );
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

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly string[];
}) {
  return (
    <label>
      <span className="mb-1 block text-xs font-medium text-forest-900">{label}</span>
      <select className={inputClass} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">Any</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function FilterInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="w-28">
      <span className="mb-1 block text-xs font-medium text-forest-900">{label}</span>
      <input className={inputClass} inputMode="numeric" value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}
