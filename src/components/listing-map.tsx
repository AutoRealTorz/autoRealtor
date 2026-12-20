"use client";

import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  clusterFromIndex,
  createPinIndex,
  padClusterBounds,
  type ClusterBounds,
  type MapPin,
  type PinClusterIndex,
} from "@/lib/map-cluster";
import { mapTileAttribution, mapTileUrl } from "@/lib/map-tiles";
import { formatCompactCad } from "@/lib/format";

export type MapBounds = ClusterBounds;

function priceIcon(pin: MapPin, active: boolean) {
  const background = active ? "#EFC794" : pin.status === "ACTIVE" ? "#1F4A38" : "#8c6a2f";
  const color = active ? "#152C22" : "#F7F4EE";
  const ring = active ? "0 0 0 3px #EFC794, 0 10px 22px rgba(21,44,34,.35)" : "0 6px 16px rgba(21,44,34,.28)";
  return L.divIcon({
    className: `ar-pin${active ? " is-active" : ""}`,
    html: `<div style="background:${background};color:${color};border-radius:999px;padding:10px 12px;font:700 12px/1.2 Outfit,sans-serif;box-shadow:${ring};white-space:nowrap;min-height:44px;display:flex;align-items:center;transform:${active ? "scale(1.08)" : "scale(1)"};transition:transform 160ms ease, box-shadow 160ms ease, background 160ms ease">${formatCompactCad(pin.price)}</div>`,
    iconSize: [76, 44],
    iconAnchor: [38, 22],
  });
}

function clusterIcon(count: number, active: boolean) {
  const background = active ? "#EFC794" : "#1F4A38";
  const color = active ? "#152C22" : "#F7F4EE";
  return L.divIcon({
    className: `ar-cluster${active ? " is-active" : ""}`,
    html: `<div style="background:${background};color:${color};border-radius:999px;min-width:44px;height:44px;display:flex;align-items:center;justify-content:center;font:700 13px/1 Outfit,sans-serif;box-shadow:0 6px 16px rgba(21,44,34,.28);padding:0 8px;transform:${active ? "scale(1.08)" : "scale(1)"};transition:transform 160ms ease, background 160ms ease">${count}</div>`,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });
}

function BoundsWatcher({ onBounds }: { onBounds: (bounds: MapBounds) => void }) {
  const onBoundsRef = useRef(onBounds);
  useEffect(() => {
    onBoundsRef.current = onBounds;
  }, [onBounds]);
  const map = useMapEvents({
    moveend: () => emit(map, onBoundsRef.current),
    zoomend: () => emit(map, onBoundsRef.current),
  });
  useEffect(() => {
    emit(map, onBoundsRef.current);
  }, [map]);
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

function FlyTo({ pin }: { pin: MapPin | null }) {
  const map = useMap();
  const lastFlownId = useRef<string | null>(null);
  const pinId = pin?.id ?? null;
  const pinLat = pin?.lat;
  const pinLng = pin?.lng;
  useEffect(() => {
    if (!pinId || pinLat === undefined || pinLng === undefined) {
      lastFlownId.current = null;
      return;
    }
    if (lastFlownId.current === pinId) return;
    lastFlownId.current = pinId;
    map.panTo([pinLat, pinLng], { animate: true, duration: 0.45 });
    if (!window.matchMedia("(max-width: 1023px)").matches) return;
    let lifted = false;
    const liftPinAbovePreview = () => {
      if (lifted) return;
      lifted = true;
      map.panBy([0, Math.round(map.getSize().y * 0.28)], { animate: true, duration: 0.35 });
    };
    map.once("moveend", liftPinAbovePreview);
    const fallback = window.setTimeout(liftPinAbovePreview, 480);
    return () => {
      map.off("moveend", liftPinAbovePreview);
      window.clearTimeout(fallback);
    };
  }, [pinId, pinLat, pinLng, map]);
  return null;
}

function FitPins({ pins }: { pins: MapPin[] }) {
  const map = useMap();
  const fitted = useRef(false);
  useEffect(() => {
    map.invalidateSize();
    if (fitted.current || pins.length === 0) return;
    fitted.current = true;
    const bounds = L.latLngBounds(pins.map((pin) => [pin.lat, pin.lng] as [number, number]));
    map.fitBounds(bounds.pad(0.18), { animate: false, maxZoom: 12 });
  }, [pins, map]);
  return null;
}

function ClusterLayer({
  pins,
  hoveredId,
  selectedId,
  onHover,
  onSelect,
}: {
  pins: MapPin[];
  hoveredId: string | null;
  selectedId: string | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}) {
  const map = useMap();
  const groupRef = useRef<L.LayerGroup | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const indexRef = useRef<PinClusterIndex | null>(null);
  const pinsRef = useRef(pins);
  const hoverRef = useRef(onHover);
  const selectRef = useRef(onSelect);
  const [view, setView] = useState<{ bounds: MapBounds; zoom: number } | null>(null);

  useEffect(() => {
    pinsRef.current = pins;
    hoverRef.current = onHover;
    selectRef.current = onSelect;
  }, [pins, onHover, onSelect]);

  useEffect(() => {
    indexRef.current = createPinIndex(pins);
  }, [pins]);

  useEffect(() => {
    const group = L.layerGroup().addTo(map);
    const markers = markersRef.current;
    groupRef.current = group;
    let frame = 0;
    const syncView = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const bounds = map.getBounds();
        setView({
          bounds: padClusterBounds({
            north: bounds.getNorth(),
            south: bounds.getSouth(),
            east: bounds.getEast(),
            west: bounds.getWest(),
          }),
          zoom: map.getZoom(),
        });
      });
    };
    map.on("moveend", syncView);
    map.on("zoomend", syncView);
    syncView();
    return () => {
      window.cancelAnimationFrame(frame);
      map.off("moveend", syncView);
      map.off("zoomend", syncView);
      group.remove();
      groupRef.current = null;
      markers.clear();
    };
  }, [map]);

  useEffect(() => {
    const group = groupRef.current;
    const index = indexRef.current;
    if (!group || !view || !index) return;

    const features = clusterFromIndex(index, view.bounds, view.zoom);
    const nextKeys = new Set<string>();
    const activeId = hoveredId ?? selectedId;

    for (const feature of features) {
      if (feature.type === "cluster") {
        const key = `cluster-${feature.id}`;
        nextKeys.add(key);
        const active = Boolean(activeId && feature.listingIds.includes(activeId));
        const existing = markersRef.current.get(key);
        if (existing) {
          existing.setLatLng([feature.lat, feature.lng]);
          existing.setIcon(clusterIcon(feature.count, active));
          existing.setZIndexOffset(active ? 900 : 700);
        } else {
          const marker = L.marker([feature.lat, feature.lng], {
            icon: clusterIcon(feature.count, active),
            zIndexOffset: active ? 900 : 700,
          });
          marker.on("click", () => {
            map.flyTo([feature.lat, feature.lng], feature.expansionZoom, { duration: 0.55 });
          });
          markersRef.current.set(key, marker);
          group.addLayer(marker);
        }
        continue;
      }

      const key = `pin-${feature.id}`;
      nextKeys.add(key);
      const active = feature.id === hoveredId || feature.id === selectedId;
      const existing = markersRef.current.get(key);
      if (existing) {
        existing.setLatLng([feature.lat, feature.lng]);
        existing.setIcon(priceIcon(feature, active));
        existing.setZIndexOffset(active ? 1000 : 400);
      } else {
        const marker = L.marker([feature.lat, feature.lng], {
          icon: priceIcon(feature, active),
          zIndexOffset: active ? 1000 : 400,
        });
        marker.on("mouseover", () => hoverRef.current(feature.id));
        marker.on("mouseout", () => hoverRef.current(null));
        marker.on("click", () => selectRef.current(feature.id));
        markersRef.current.set(key, marker);
        group.addLayer(marker);
      }
    }

    for (const [key, marker] of markersRef.current) {
      if (!nextKeys.has(key)) {
        group.removeLayer(marker);
        markersRef.current.delete(key);
      }
    }
  }, [pins, view, map, hoveredId, selectedId]);

  return null;
}

function ResizeOnLayout({ layoutKey }: { layoutKey?: string }) {
  const map = useMap();
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => map.invalidateSize());
    return () => window.cancelAnimationFrame(frame);
  }, [layoutKey, map]);
  return null;
}

export function ListingMap({
  pins,
  hoveredId,
  selectedId,
  onHover,
  onSelect,
  onBounds,
  layoutKey,
}: {
  pins: MapPin[];
  hoveredId: string | null;
  selectedId: string | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
  onBounds: (bounds: MapBounds) => void;
  layoutKey?: string;
}) {
  return (
    <MapContainer center={[44.68, -63.62]} zoom={11} className="h-full w-full" scrollWheelZoom attributionControl>
      <TileLayer attribution={mapTileAttribution()} url={mapTileUrl()} />
      <BoundsWatcher onBounds={onBounds} />
      <FitPins pins={pins} />
      <ResizeOnLayout layoutKey={layoutKey} />
      <FlyTo pin={pins.find((pin) => pin.id === selectedId) ?? null} />
      <ClusterLayer pins={pins} hoveredId={hoveredId} selectedId={selectedId} onHover={onHover} onSelect={onSelect} />
    </MapContainer>
  );
}
