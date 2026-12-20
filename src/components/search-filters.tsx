"use client";

import { SaveSearchForm } from "@/components/save-search-form";
import { inputClass } from "@/components/ui";
import { COMMUNITIES, NEIGHBOURHOODS } from "@/lib/neighbourhoods";
import { LISTING_STATUSES, PROPERTY_TYPES, SORT_OPTIONS, type SortOption } from "@/lib/listings/types";

export const SORT_LABEL: Record<SortOption, string> = {
  newest: "Newest",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  "beds-desc": "Most bedrooms",
  "sqft-desc": "Largest",
  "dom-asc": "Fewest days on market",
};

export const STATUS_LABEL: Record<(typeof LISTING_STATUSES)[number], string> = {
  ACTIVE: "Active",
  PENDING: "Pending",
  CONDITIONAL: "Conditional",
  SOLD: "Sold",
};

export type SearchFilterValues = {
  q: string;
  city: string;
  neighbourhood: string;
  minPrice: string;
  maxPrice: string;
  minBeds: string;
  minBaths: string;
  propertyType: string;
  status: string;
  minSqft: string;
  maxDaysOnMarket: string;
  sort: SortOption;
  favoritesOnly: boolean;
  followMap: boolean;
};

export function SearchFilterFields({
  values,
  onChange,
  signedIn,
}: {
  values: SearchFilterValues;
  onChange: (patch: Partial<SearchFilterValues>) => void;
  signedIn: boolean;
}) {
  return (
    <div className="grid gap-3">
      <div className="grid grid-cols-2 gap-3">
        <FilterSelect label="Community" value={values.city} onChange={(city) => onChange({ city })} options={COMMUNITIES} />
        <FilterSelect
          label="Neighbourhood"
          value={values.neighbourhood}
          onChange={(neighbourhood) => onChange({ neighbourhood })}
          options={NEIGHBOURHOODS}
        />
        <FilterInput label="Min price" value={values.minPrice} onChange={(minPrice) => onChange({ minPrice })} />
        <FilterInput label="Max price" value={values.maxPrice} onChange={(maxPrice) => onChange({ maxPrice })} />
        <FilterSelect label="Beds" value={values.minBeds} onChange={(minBeds) => onChange({ minBeds })} options={["1", "2", "3", "4", "5"]} formatOption={(option) => `${option}+`} />
        <FilterSelect label="Baths" value={values.minBaths} onChange={(minBaths) => onChange({ minBaths })} options={["1", "2", "3"]} formatOption={(option) => `${option}+`} />
        <FilterSelect label="Type" value={values.propertyType} onChange={(propertyType) => onChange({ propertyType })} options={PROPERTY_TYPES} />
        <FilterSelect
          label="Status"
          value={values.status}
          onChange={(status) => onChange({ status })}
          options={LISTING_STATUSES}
          formatOption={(option) => STATUS_LABEL[option as keyof typeof STATUS_LABEL] ?? option}
        />
        <FilterInput label="Min sq ft" value={values.minSqft} onChange={(minSqft) => onChange({ minSqft })} />
        <FilterInput label="Max days listed" value={values.maxDaysOnMarket} onChange={(maxDaysOnMarket) => onChange({ maxDaysOnMarket })} />
      </div>
      <label>
        <span className="mb-1 block text-xs font-medium text-forest-900">Sort</span>
        <select className={inputClass} value={values.sort} onChange={(event) => onChange({ sort: event.target.value as SortOption })}>
          {SORT_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {SORT_LABEL[option]}
            </option>
          ))}
        </select>
      </label>
      <label className="flex min-h-11 items-center gap-2 text-sm text-forest-900">
        <input className="h-5 w-5 accent-forest-700" type="checkbox" checked={values.favoritesOnly} onChange={(event) => onChange({ favoritesOnly: event.target.checked })} />
        Saved homes only
      </label>
      <label className="flex min-h-11 items-center gap-2 text-sm text-forest-900">
        <input className="h-5 w-5 accent-forest-700" type="checkbox" checked={values.followMap} onChange={(event) => onChange({ followMap: event.target.checked })} />
        Search this map area
      </label>
      <SaveSearchForm
        signedIn={signedIn}
        criteria={{
          q: values.q,
          city: values.city,
          neighbourhood: values.neighbourhood,
          minPrice: values.minPrice,
          maxPrice: values.maxPrice,
          minBeds: values.minBeds,
          minBaths: values.minBaths,
          propertyType: values.propertyType,
        }}
      />
    </div>
  );
}

export function DesktopSearchFilters({
  values,
  onChange,
  signedIn,
}: {
  values: SearchFilterValues;
  onChange: (patch: Partial<SearchFilterValues>) => void;
  signedIn: boolean;
}) {
  return (
    <div className="mx-auto hidden max-w-[1600px] lg:block">
      <div className="grid grid-cols-6 gap-2 xl:grid-cols-8">
        <label className="col-span-2">
          <span className="mb-1 block text-xs font-medium text-forest-900">Search</span>
          <input
            className={inputClass}
            value={values.q}
            onChange={(event) => onChange({ q: event.target.value })}
            placeholder="Address, sample ID, neighbourhood"
          />
        </label>
        <FilterSelect label="Community" value={values.city} onChange={(city) => onChange({ city })} options={COMMUNITIES} />
        <FilterSelect
          label="Neighbourhood"
          value={values.neighbourhood}
          onChange={(neighbourhood) => onChange({ neighbourhood })}
          options={NEIGHBOURHOODS}
        />
        <FilterInput label="Min price" value={values.minPrice} onChange={(minPrice) => onChange({ minPrice })} />
        <FilterInput label="Max price" value={values.maxPrice} onChange={(maxPrice) => onChange({ maxPrice })} />
        <FilterSelect label="Beds" value={values.minBeds} onChange={(minBeds) => onChange({ minBeds })} options={["1", "2", "3", "4", "5"]} formatOption={(option) => `${option}+`} />
        <FilterSelect label="Baths" value={values.minBaths} onChange={(minBaths) => onChange({ minBaths })} options={["1", "2", "3"]} formatOption={(option) => `${option}+`} />
      </div>
      <div className="mt-2 flex flex-wrap items-end gap-2">
        <div className="grid min-w-0 flex-1 grid-cols-2 gap-2 md:grid-cols-5">
          <FilterSelect label="Type" value={values.propertyType} onChange={(propertyType) => onChange({ propertyType })} options={PROPERTY_TYPES} />
          <FilterSelect
            label="Status"
            value={values.status}
            onChange={(status) => onChange({ status })}
            options={LISTING_STATUSES}
            formatOption={(option) => STATUS_LABEL[option as keyof typeof STATUS_LABEL] ?? option}
          />
          <FilterInput label="Min sq ft" value={values.minSqft} onChange={(minSqft) => onChange({ minSqft })} />
          <FilterInput label="Max days listed" value={values.maxDaysOnMarket} onChange={(maxDaysOnMarket) => onChange({ maxDaysOnMarket })} />
          <label>
            <span className="mb-1 block text-xs font-medium text-forest-900">Sort</span>
            <select className={inputClass} value={values.sort} onChange={(event) => onChange({ sort: event.target.value as SortOption })}>
              {SORT_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {SORT_LABEL[option]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-3 pb-0.5">
          <label className="flex min-h-11 items-center gap-2 text-sm text-forest-900">
            <input className="h-5 w-5 accent-forest-700" type="checkbox" checked={values.favoritesOnly} onChange={(event) => onChange({ favoritesOnly: event.target.checked })} />
            Saved
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm text-forest-900">
            <input className="h-5 w-5 accent-forest-700" type="checkbox" checked={values.followMap} onChange={(event) => onChange({ followMap: event.target.checked })} />
            Map area
          </label>
          <SaveSearchForm
            signedIn={signedIn}
            criteria={{
              q: values.q,
              city: values.city,
              neighbourhood: values.neighbourhood,
              minPrice: values.minPrice,
              maxPrice: values.maxPrice,
              minBeds: values.minBeds,
              minBaths: values.minBaths,
              propertyType: values.propertyType,
            }}
          />
        </div>
      </div>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
  formatOption,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly string[];
  formatOption?: (option: string) => string;
}) {
  return (
    <label className="min-w-0">
      <span className="mb-1 block text-xs font-medium text-forest-900">{label}</span>
      <select className={inputClass} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">Any</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {formatOption ? formatOption(option) : option}
          </option>
        ))}
      </select>
    </label>
  );
}

function FilterInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="min-w-0">
      <span className="mb-1 block text-xs font-medium text-forest-900">{label}</span>
      <input className={inputClass} inputMode="numeric" value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}
