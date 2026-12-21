import Supercluster from "supercluster";

export type MapPin = {
  id: string;
  slug: string;
  lat: number;
  lng: number;
  price: number;
  status: string;
};

export type ClusterBounds = {
  north: number;
  south: number;
  east: number;
  west: number;
};

export type ClusterFeature =
  | {
      type: "pin";
      id: string;
      slug: string;
      lat: number;
      lng: number;
      price: number;
      status: string;
    }
  | {
      type: "cluster";
      id: number;
      lat: number;
      lng: number;
      count: number;
      expansionZoom: number;
      listingIds: string[];
    };

type PinProps = MapPin;

export type PinClusterIndex = Supercluster<PinProps>;

export function createPinIndex(
  pins: MapPin[],
  options: { radius?: number; maxZoom?: number } = {},
): PinClusterIndex {
  const index = new Supercluster<PinProps>({
    radius: options.radius ?? 88,
    maxZoom: options.maxZoom ?? 16,
    minPoints: 2,
  });
  index.load(
    pins.map((pin) => ({
      type: "Feature" as const,
      properties: pin,
      geometry: { type: "Point" as const, coordinates: [pin.lng, pin.lat] },
    })),
  );
  return index;
}

export function clusterFromIndex(index: PinClusterIndex, bounds: ClusterBounds, zoom: number): ClusterFeature[] {
  const clusters = index.getClusters([bounds.west, bounds.south, bounds.east, bounds.north], Math.round(zoom));
  return clusters.map((feature) => {
    const [lng, lat] = feature.geometry.coordinates;
    const props = feature.properties as PinProps & { cluster?: boolean; cluster_id?: number; point_count?: number };
    if (props.cluster && props.cluster_id !== undefined) {
      const leaves = index.getLeaves(props.cluster_id, Infinity);
      return {
        type: "cluster" as const,
        id: props.cluster_id,
        lat,
        lng,
        count: props.point_count ?? leaves.length,
        expansionZoom: index.getClusterExpansionZoom(props.cluster_id),
        listingIds: leaves.map((leaf) => leaf.properties.id),
      };
    }
    return {
      type: "pin" as const,
      id: props.id,
      slug: props.slug,
      lat,
      lng,
      price: props.price,
      status: props.status,
    };
  });
}

export function clusterPins(
  pins: MapPin[],
  bounds: ClusterBounds,
  zoom: number,
  options: { radius?: number; maxZoom?: number } = {},
): ClusterFeature[] {
  return clusterFromIndex(createPinIndex(pins, options), bounds, zoom);
}

export function padClusterBounds(bounds: ClusterBounds, pad = 0.12): ClusterBounds {
  const latPad = (bounds.north - bounds.south) * pad;
  const lngPad = (bounds.east - bounds.west) * pad;
  return {
    north: bounds.north + latPad,
    south: bounds.south - latPad,
    east: bounds.east + lngPad,
    west: bounds.west - lngPad,
  };
}
