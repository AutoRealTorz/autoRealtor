export const DEFAULT_MAP_TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
export const DEFAULT_MAP_TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

export function mapTileUrl(env: Record<string, string | undefined> = process.env): string {
  return env.NEXT_PUBLIC_MAP_TILE_URL?.trim() || DEFAULT_MAP_TILE_URL;
}

export function mapTileAttribution(env: Record<string, string | undefined> = process.env): string {
  return env.NEXT_PUBLIC_MAP_TILE_ATTRIBUTION?.trim() || DEFAULT_MAP_TILE_ATTRIBUTION;
}

export function mapTileImageHosts(tileUrl: string = mapTileUrl()): string[] {
  const hosts = new Set<string>(["https://*.tile.openstreetmap.org"]);
  const matches = tileUrl.match(/https?:\/\/[^/{]+/g) ?? [];
  for (const origin of matches) {
    hosts.add(origin.replace("{s}.", "*."));
    try {
      const parsed = new URL(origin.replace("{s}", "a"));
      hosts.add(`${parsed.protocol}//${parsed.host}`);
      if (parsed.host.startsWith("a.")) {
        hosts.add(`${parsed.protocol}//*.${parsed.host.slice(2)}`);
      }
    } catch {
      // Ignore unparsable tile origins; the default OSM hosts remain allowed.
    }
  }
  return [...hosts];
}
