"use client";

import { useState, useSyncExternalStore } from "react";
import { toggleFavorite } from "@/app/actions/favorites";

const STORAGE_KEY = "ar_favorites";
const EMPTY_FAVORITES: string[] = [];
let cachedRaw = "";
let cachedIds: string[] = EMPTY_FAVORITES;

export function readLocalFavorites(): string[] {
  if (typeof window === "undefined") return EMPTY_FAVORITES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) ?? "[]";
    if (raw === cachedRaw) return cachedIds;
    cachedRaw = raw;
    cachedIds = JSON.parse(raw) as string[];
    return cachedIds;
  } catch {
    return EMPTY_FAVORITES;
  }
}

export function writeLocalFavorites(ids: string[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  window.dispatchEvent(new Event("ar-favorites"));
}

export function FavoriteButton({
  listingId,
  initialSaved,
  signedIn,
}: {
  listingId: string;
  initialSaved: boolean;
  signedIn: boolean;
}) {
  const localSaved = useSyncExternalStore(subscribeFavorites, readLocalFavorites, () => EMPTY_FAVORITES);
  const [serverSaved, setServerSaved] = useState(initialSaved);
  const saved = signedIn ? serverSaved : localSaved.includes(listingId);

  return (
    <button
      type="button"
      className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-3 text-xs font-semibold ${saved ? "bg-gold-400 text-forest-950" : "bg-white text-forest-800 ring-1 ring-forest-900/15"}`}
      aria-pressed={saved}
      aria-label={saved ? "Remove from saved homes" : "Save this home"}
      onClick={async (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (!signedIn) {
          const current = new Set(readLocalFavorites());
          if (current.has(listingId)) current.delete(listingId);
          else current.add(listingId);
          writeLocalFavorites([...current]);
          return;
        }
        const result = await toggleFavorite(listingId);
        setServerSaved(result.saved);
      }}
    >
      {saved ? "Saved" : "Save"}
    </button>
  );
}

function subscribeFavorites(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener("ar-favorites", onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener("ar-favorites", onStoreChange);
  };
}
