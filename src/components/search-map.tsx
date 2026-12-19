"use client";

import dynamic from "next/dynamic";
import { MapSkeleton } from "@/components/skeletons";
import type { MapPin } from "@/lib/map-cluster";
import type { MapBounds } from "@/components/listing-map";

const ListingMap = dynamic(() => import("@/components/listing-map").then((mod) => mod.ListingMap), {
  ssr: false,
  loading: () => <MapSkeleton />,
});

export function SearchMap(props: {
  pins: MapPin[];
  hoveredId: string | null;
  selectedId: string | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
  onBounds: (bounds: MapBounds) => void;
  layoutKey?: string;
}) {
  return <ListingMap {...props} />;
}
