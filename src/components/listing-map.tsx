"use client";

import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { clusterPins, type ClusterBounds, type MapPin } from "@/lib/map-cluster";
import { mapTileAttribution, mapTileUrl } from "@/lib/map-tiles";
import { formatCad } from "@/lib/format";

export type MapBounds = ClusterBounds;

function priceIcon(pin: MapPin, active: boolean) {
  const background = active ? "#EFC794" : pin.status === "ACTIVE" ? "#1F4A38" : "#8c6a2f";
  const color = active ? "#152C22" : "#F7F4EE";
  return L.divIcon({
    className: "ar-pin",
    html: `<div style="background:${background};color:${color};border-radius:999px;padding:10px 12px;font:600 12px/1.2 Outfit,sans-serif;box-shadow:0 6px 16px rgba(7,21,16,.28);white-space:nowrap;min-height:44px;display:flex;align-items:center">${formatCad(pin.price)}</div>`,
    iconSize: [88, 44],
    iconAnchor: [44, 22],
  });
}

function clusterIcon(count: number) {
  return L.divIcon({
    className: "ar-cluster",
    html: `<div style="background:#1F4A38;color:#F7F4EE;border-radius:999px;min-width:44px;height:44px;display:flex;align-items:center;justify-content:center;font:700 13px/1 Outfit,sans-serif;box-shadow:0 6px 16px rgba(21,44,34,.28);padding:0 8px">${count}</div>`,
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
  useEffect(() => {
    if (!pin) return;
    map.panTo([pin.lat, pin.lng], { animate: true });
  }, [pin, map]);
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
  const pinsRef = useRef(pins);
  const hoveredRef = useRef(hoveredId);
  const selectedRef = useRef(selectedId);
  const hoverRef = useRef(onHover);
  const selectRef = useRef(onSelect);
  const [view, setView] = useState<{ bounds: MapBounds; zoom: number } | null>(null);

  useEffect(() => {
    pinsRef.current = pins;
    hoveredRef.current = hoveredId;
    selectedRef.current = selectedId;
    hoverRef.current = onHover;
    selectRef.current = onSelect;
  }, [pins, hoveredId, selectedId, onHover, onSelect]);

  useEffect(() => {
    const group = L.layerGroup().addTo(map);
    const markers = markersRef.current;
    groupRef.current = group;
    const syncView = () => {
      const bounds = map.getBounds();
      setView({
        bounds: {
          north: bounds.getNorth(),
          south: bounds.getSouth(),
          east: bounds.getEast(),
          west: bounds.getWest(),
        },
        zoom: map.getZoom(),
      });
    };
    map.on("moveend", syncView);
    map.on("zoomend", syncView);
    syncView();
    return () => {
      map.off("moveend", syncView);
      map.off("zoomend", syncView);
      group.remove();
      groupRef.current = null;
      markers.clear();
    };
  }, [map]);

  useEffect(() => {
    const group = groupRef.current;
    if (!group || !view) return;
    group.clearLayers();
    markersRef.current.clear();
    const features = clusterPins(pins, view.bounds, view.zoom);
    for (const feature of features) {
      if (feature.type === "cluster") {
        const marker = L.marker([feature.lat, feature.lng], { icon: clusterIcon(feature.count) });
        marker.on("click", () => {
          map.flyTo([feature.lat, feature.lng], feature.expansionZoom, { duration: 0.45 });
        });
        group.addLayer(marker);
        continue;
      }
      const active = feature.id === hoveredRef.current || feature.id === selectedRef.current;
      const marker = L.marker([feature.lat, feature.lng], { icon: priceIcon(feature, active) });
      marker.on("mouseover", () => hoverRef.current(feature.id));
      marker.on("mouseout", () => hoverRef.current(null));
      marker.on("click", () => selectRef.current(feature.id));
      markersRef.current.set(feature.id, marker);
      group.addLayer(marker);
    }
  }, [pins, view, map]);

  useEffect(() => {
    for (const [id, marker] of markersRef.current) {
      const pin = pinsRef.current.find((item) => item.id === id);
      if (!pin) continue;
      marker.setIcon(priceIcon(pin, id === hoveredId || id === selectedId));
    }
  }, [hoveredId, selectedId]);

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
      <ClusterLayer
        pins={pins}
        hoveredId={hoveredId}
        selectedId={selectedId}
        onHover={onHover}
        onSelect={onSelect}
      />
    </MapContainer>
  );
}
