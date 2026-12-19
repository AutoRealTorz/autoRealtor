"use client";

import dynamic from "next/dynamic";
import type { ListingSummary } from "@/lib/listings/types";
import type { MapBounds } from "@/components/listing-map";

const ListingMap = dynamic(() => import("@/components/listing-map").then((mod) => mod.ListingMap), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center bg-forest-900 text-sm text-gold-200">Loading map…</div>,
});

export function SearchMap(props: {
  listings: ListingSummary[];
  hoveredId: string | null;
  selectedId: string | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
  onBounds: (bounds: MapBounds) => void;
}) {
  return <ListingMap {...props} />;
}
