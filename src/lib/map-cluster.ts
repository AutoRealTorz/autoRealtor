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
    };

type PinProps = MapPin;

export function clusterPins(
  pins: MapPin[],
  bounds: ClusterBounds,
  zoom: number,
  options: { radius?: number; maxZoom?: number } = {},
): ClusterFeature[] {
  const index = new Supercluster<PinProps>({
    radius: options.radius ?? 60,
    maxZoom: options.maxZoom ?? 16,
  });
  index.load(
    pins.map((pin) => ({
      type: "Feature" as const,
      properties: pin,
      geometry: { type: "Point" as const, coordinates: [pin.lng, pin.lat] },
    })),
  );

  const clusters = index.getClusters([bounds.west, bounds.south, bounds.east, bounds.north], Math.round(zoom));
  return clusters.map((feature) => {
    const [lng, lat] = feature.geometry.coordinates;
    const props = feature.properties as PinProps & { cluster?: boolean; cluster_id?: number; point_count?: number };
    if (props.cluster && props.cluster_id !== undefined) {
      return {
        type: "cluster" as const,
        id: props.cluster_id,
        lat,
        lng,
        count: props.point_count ?? 0,
        expansionZoom: index.getClusterExpansionZoom(props.cluster_id),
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
