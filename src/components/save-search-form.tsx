"use client";

import { saveCurrentSearch } from "@/app/actions/searches";
import { btnGhost, inputClass } from "@/components/ui";

export function SaveSearchForm({
  signedIn,
  criteria,
}: {
  signedIn: boolean;
  criteria: {
    q: string;
    city: string;
    neighbourhood: string;
    minPrice: string;
    maxPrice: string;
    minBeds: string;
    minBaths: string;
    propertyType: string;
  };
}) {
  if (!signedIn) {
    return (
      <a className={`${btnGhost} mb-2`} href="/login?next=/listings">
        Sign in to save this search
      </a>
    );
  }

  return (
    <form action={saveCurrentSearch} className="flex flex-wrap items-end gap-2 pb-2">
      <input type="hidden" name="q" value={criteria.q} />
      <input type="hidden" name="city" value={criteria.city} />
      <input type="hidden" name="neighbourhood" value={criteria.neighbourhood} />
      <input type="hidden" name="minPrice" value={criteria.minPrice} />
      <input type="hidden" name="maxPrice" value={criteria.maxPrice} />
      <input type="hidden" name="minBeds" value={criteria.minBeds} />
      <input type="hidden" name="minBaths" value={criteria.minBaths} />
      <input type="hidden" name="propertyType" value={criteria.propertyType} />
      <label>
        <span className="mb-1 block text-xs font-medium text-forest-900">Alert</span>
        <select className={inputClass} name="alertFrequency" defaultValue="DAILY">
          <option value="INSTANT">Instant</option>
          <option value="DAILY">Daily</option>
          <option value="WEEKLY">Weekly</option>
        </select>
      </label>
      <button className={btnGhost} type="submit">
        Save this search
      </button>
    </form>
  );
}
