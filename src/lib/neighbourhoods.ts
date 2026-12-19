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
  "Waverley",
  "Sackville",
  "Lower Sackville",
  "Fall River",
  "Cole Harbour",
  "Eastern Passage",
  "Timberlea",
  "Hammonds Plains",
  "Tantallon",
  "Rockingham",
] as const;

export type Neighbourhood = (typeof NEIGHBOURHOODS)[number];

export const COMMUNITIES = [
  "Halifax",
  "Dartmouth",
  "Bedford",
  "Sackville",
  "Waverley",
  "Fall River",
  "Cole Harbour",
  "Timberlea",
  "Tantallon",
] as const;

export function isNeighbourhood(value: string): value is Neighbourhood {
  return (NEIGHBOURHOODS as readonly string[]).includes(value);
}

export function normalizeNeighbourhood(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}
