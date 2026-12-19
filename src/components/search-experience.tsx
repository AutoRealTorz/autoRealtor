"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { ListingCard } from "@/components/listing-card";
import { SaveSearchForm } from "@/components/save-search-form";
import { SearchMap } from "@/components/search-map";
import { readLocalFavorites } from "@/components/favorite-button";
import { inputClass } from "@/components/ui";
import { COMMUNITIES, NEIGHBOURHOODS } from "@/lib/neighbourhoods";
import { applySearch } from "@/lib/listings/search";
import { IDX_DISCLAIMER } from "@/lib/copy";
import { PROPERTY_TYPES, SORT_OPTIONS, type ListingSummary, type SortOption } from "@/lib/listings/types";
import type { MapBounds } from "@/components/listing-map";

const SORT_LABEL: Record<SortOption, string> = {
  newest: "Newest",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  "beds-desc": "Most bedrooms",
  "sqft-desc": "Largest",
  "dom-asc": "Fewest days on market",
};

export function SearchExperience({
  listings,
  signedIn,
  savedIds,
}: {
  listings: ListingSummary[];
  signedIn: boolean;
  savedIds: string[];
}) {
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
  const localSaved = useSyncExternalStore(subscribeFavorites, readLocalFavorites, emptyFavorites);
  const favoriteIds = signedIn ? savedIds : localSaved;

  const visible = useMemo(() => {
    const result = applySearch(listings, {
      q,
      city: city || undefined,
      neighbourhood: neighbourhood || undefined,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      minBeds: minBeds ? Number(minBeds) : undefined,
      minBaths: minBaths ? Number(minBaths) : undefined,
      propertyType: propertyType || undefined,
      status: status || undefined,
      minSqft: minSqft ? Number(minSqft) : undefined,
      maxDaysOnMarket: maxDaysOnMarket ? Number(maxDaysOnMarket) : undefined,
      sort,
      favoritesOnly,
      favoriteIds,
      ...(followMap && bounds ? bounds : {}),
    });
    return result;
  }, [
    listings,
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
            listings={visible.listings}
            hoveredId={hoveredId}
            selectedId={selectedId}
            onHover={setHoveredId}
            onSelect={(id) => {
              setSelectedId(id);
              document.getElementById(`listing-${id}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
            }}
            onBounds={setBounds}
          />
        </div>
        <div className="min-h-0 overflow-y-auto bg-cream px-4 py-4">
          <p className="text-sm text-forest-800">
            {visible.total} sample {visible.total === 1 ? "home" : "homes"}
            {visible.truncated ? " · showing the first 500" : ""}
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {visible.listings.map((listing) => (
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
          {visible.listings.length === 0 ? <p className="mt-8 text-sm text-muted">No sample homes match those filters.</p> : null}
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
