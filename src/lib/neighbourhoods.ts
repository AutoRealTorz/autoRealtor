export const NEIGHBOURHOODS = [
  "Downtown Halifax",
  "Schmidtville",
  "South End",
  "West End",
  "North End",
  "Hydrostone",
  "Downtown Dartmouth",
  "North Dartmouth",
  "Bedford",
  "Clayton Park",
  "Fairview",
  "Spryfield",
] as const;

export type Neighbourhood = (typeof NEIGHBOURHOODS)[number];

export function isNeighbourhood(value: string): value is Neighbourhood {
  return (NEIGHBOURHOODS as readonly string[]).includes(value);
}

export function normalizeNeighbourhood(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}
