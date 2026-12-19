"use client";

import { useEffect, useRef } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { ListingSummary } from "@/lib/listings/types";
import { formatCad } from "@/lib/format";

export type MapBounds = { north: number; south: number; east: number; west: number };

function priceIcon(listing: ListingSummary, active: boolean) {
  const background = active ? "#C6A664" : listing.status === "ACTIVE" ? "#1B4332" : "#8c6a2f";
  const color = active ? "#071510" : "#F6F1E7";
  return L.divIcon({
    className: "ar-pin",
    html: `<div style="background:${background};color:${color};border-radius:999px;padding:4px 8px;font:600 11px/1.2 Outfit,sans-serif;box-shadow:0 6px 16px rgba(7,21,16,.28);white-space:nowrap">${formatCad(listing.price)}</div>`,
    iconSize: [72, 24],
    iconAnchor: [36, 12],
  });
}

function BoundsWatcher({ onBounds }: { onBounds: (bounds: MapBounds) => void }) {
  const map = useMapEvents({
    moveend: () => emit(map, onBounds),
    zoomend: () => emit(map, onBounds),
  });
  useEffect(() => {
    emit(map, onBounds);
  }, [map, onBounds]);
  return null;
}

function emit(map: L.Map, onBounds: (bounds: MapBounds) => void) {
  const bounds = map.getBounds();
  onBounds({
    north: bounds.getNorth(),
    south: bounds.getSouth(),
    east: bounds.getEast(),
    west: bounds.getWest(),
  });
}

function FlyTo({ listing }: { listing: ListingSummary | null }) {
  const map = useMap();
  useEffect(() => {
    if (!listing) return;
    map.panTo([listing.lat, listing.lng], { animate: true });
  }, [listing, map]);
  return null;
}

function FitListings({ listings }: { listings: ListingSummary[] }) {
  const map = useMap();
  const fitted = useRef(false);
  useEffect(() => {
    map.invalidateSize();
    if (fitted.current || listings.length === 0) return;
    fitted.current = true;
    const bounds = L.latLngBounds(listings.map((listing) => [listing.lat, listing.lng] as [number, number]));
    map.fitBounds(bounds.pad(0.18), { animate: false, maxZoom: 12 });
  }, [listings, map]);
  return null;
}

export function ListingMap({
  listings,
  hoveredId,
  selectedId,
  onHover,
  onSelect,
  onBounds,
}: {
  listings: ListingSummary[];
  hoveredId: string | null;
  selectedId: string | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
  onBounds: (bounds: MapBounds) => void;
}) {
  return (
    <MapContainer
      center={[44.68, -63.62]}
      zoom={11}
      className="h-full w-full"
      scrollWheelZoom
      attributionControl
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <BoundsWatcher onBounds={onBounds} />
      <FitListings listings={listings} />
      <FlyTo listing={listings.find((listing) => listing.id === selectedId) ?? null} />
      {listings.map((listing) => (
        <Marker
          key={listing.id}
          position={[listing.lat, listing.lng]}
          icon={priceIcon(listing, listing.id === hoveredId || listing.id === selectedId)}
          eventHandlers={{
            mouseover: () => onHover(listing.id),
            mouseout: () => onHover(null),
            click: () => onSelect(listing.id),
          }}
        />
      ))}
    </MapContainer>
  );
}
