export function escapeODataString(value: string): string {
  return value.replace(/'/g, "''");
}

export function odataKeyPath(resource: string, key: string): string {
  return `${resource}('${escapeODataString(key)}')`;
}

export function buildODataQuery(params: Record<string, string | number | boolean | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const encoded = search.toString();
  return encoded ? `?${encoded}` : "";
}

export function modifiedAfterFilter(isoTimestamp: string): string {
  return `ModificationTimestamp gt ${isoTimestamp}`;
}

export function readNextLink(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const next = (payload as { "@odata.nextLink"?: unknown })["@odata.nextLink"];
  return typeof next === "string" && next.trim() ? next : null;
}

export function readODataValue<T>(payload: unknown): T[] {
  if (!payload || typeof payload !== "object") return [];
  const value = (payload as { value?: unknown }).value;
  return Array.isArray(value) ? (value as T[]) : [];
}

export function resolveODataUrl(baseUrl: string, pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const base = baseUrl.replace(/\/$/, "");
  const path = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${base}${path}`;
}

export function replicationPath(destinationId?: string | null): string {
  if (destinationId) {
    return `Property/PropertyReplication(DestinationId=${encodeURIComponent(destinationId)})`;
  }
  return "Property/PropertyReplication()";
}
