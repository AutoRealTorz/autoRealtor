/** Service Nova Scotia municipal deed transfer tax schedule, July 2026. Confirm the current rate with the municipality before closing. */
export const NS_DTT_SCHEDULE_NOTE =
  "Nova Scotia deed transfer tax is set by each of the 49 municipalities. Rates below follow the Service Nova Scotia July 2026 schedule and are estimates only.";

export type NsMunicipality = {
  name: string;
  county: string;
  rate: number;
  aliases: readonly string[];
};

export const NS_MUNICIPALITIES: readonly NsMunicipality[] = [
  { name: "Municipality of the County of Annapolis", county: "Annapolis", rate: 0.015, aliases: ["annapolis", "annapolis county", "county of annapolis"] },
  { name: "Town of Annapolis Royal", county: "Annapolis", rate: 0.015, aliases: ["annapolis royal"] },
  { name: "Town of Middleton", county: "Annapolis", rate: 0.015, aliases: ["middleton"] },
  { name: "Municipality of the County of Antigonish", county: "Antigonish", rate: 0.01, aliases: ["antigonish county", "county of antigonish"] },
  { name: "Town of Antigonish", county: "Antigonish", rate: 0.015, aliases: ["antigonish", "town of antigonish"] },
  { name: "Cape Breton Regional Municipality", county: "Cape Breton", rate: 0.015, aliases: ["cape breton", "cbrm", "sydney", "glace bay", "new waterford", "north sydney", "sydney mines"] },
  { name: "Municipality of Colchester", county: "Colchester", rate: 0.015, aliases: ["colchester", "colchester county", "municipality of the county of colchester"] },
  { name: "Town of Stewiacke", county: "Colchester", rate: 0.01, aliases: ["stewiacke"] },
  { name: "Town of Truro", county: "Colchester", rate: 0.015, aliases: ["truro"] },
  { name: "Municipality of the County of Cumberland", county: "Cumberland", rate: 0.015, aliases: ["cumberland", "cumberland county"] },
  { name: "Town of Amherst", county: "Cumberland", rate: 0.015, aliases: ["amherst"] },
  { name: "Town of Oxford", county: "Cumberland", rate: 0.015, aliases: ["oxford"] },
  { name: "Municipality of the District of Clare", county: "Digby", rate: 0.01, aliases: ["clare", "district of clare"] },
  { name: "Municipality of the District of Digby", county: "Digby", rate: 0.01, aliases: ["digby county", "district of digby", "municipality of digby"] },
  { name: "Town of Digby", county: "Digby", rate: 0.015, aliases: ["digby", "town of digby"] },
  { name: "Municipality of the District of Guysborough", county: "Guysborough", rate: 0.01, aliases: ["guysborough", "district of guysborough"] },
  { name: "Municipality of the District of St. Mary's", county: "Guysborough", rate: 0.0125, aliases: ["st marys", "st. mary's", "district of st marys"] },
  { name: "Town of Mulgrave", county: "Guysborough", rate: 0.015, aliases: ["mulgrave"] },
  {
    name: "Halifax Regional Municipality",
    county: "Halifax",
    rate: 0.015,
    aliases: [
      "halifax",
      "hrm",
      "halifax regional municipality",
      "dartmouth",
      "bedford",
      "sackville",
      "lower sackville",
      "waverley",
      "fall river",
      "cole harbour",
      "timberlea",
      "hammonds plains",
      "tantallon",
      "eastern passage",
    ],
  },
  { name: "Municipality of the District of East Hants", county: "Hants", rate: 0.015, aliases: ["east hants", "hants east", "district of hants east", "municipality of the district of hants east"] },
  { name: "West Hants Regional Municipality", county: "Hants", rate: 0.015, aliases: ["west hants", "windsor"] },
  { name: "Municipality of the County of Inverness", county: "Inverness", rate: 0.015, aliases: ["inverness", "inverness county"] },
  { name: "Town of Port Hawkesbury", county: "Inverness", rate: 0.015, aliases: ["port hawkesbury"] },
  { name: "Municipality of the County of Kings", county: "Kings", rate: 0.015, aliases: ["kings", "kings county", "county of kings"] },
  { name: "Town of Berwick", county: "Kings", rate: 0.0125, aliases: ["berwick"] },
  { name: "Town of Kentville", county: "Kings", rate: 0.015, aliases: ["kentville"] },
  { name: "Town of Wolfville", county: "Kings", rate: 0.015, aliases: ["wolfville"] },
  { name: "Municipality of the District of Chester", county: "Lunenburg", rate: 0.015, aliases: ["chester", "district of chester"] },
  { name: "Municipality of the District of Lunenburg", county: "Lunenburg", rate: 0.0125, aliases: ["lunenburg county", "district of lunenburg", "municipality of lunenburg"] },
  { name: "Town of Bridgewater", county: "Lunenburg", rate: 0.015, aliases: ["bridgewater"] },
  { name: "Town of Lunenburg", county: "Lunenburg", rate: 0.015, aliases: ["lunenburg", "town of lunenburg"] },
  { name: "Town of Mahone Bay", county: "Lunenburg", rate: 0.015, aliases: ["mahone bay"] },
  { name: "Municipality of the County of Pictou", county: "Pictou", rate: 0.01, aliases: ["pictou county", "county of pictou"] },
  { name: "Town of New Glasgow", county: "Pictou", rate: 0.01, aliases: ["new glasgow"] },
  { name: "Town of Pictou", county: "Pictou", rate: 0.01, aliases: ["pictou", "town of pictou"] },
  { name: "Town of Stellarton", county: "Pictou", rate: 0.01, aliases: ["stellarton"] },
  { name: "Town of Trenton", county: "Pictou", rate: 0.01, aliases: ["trenton"] },
  { name: "Town of Westville", county: "Pictou", rate: 0.01, aliases: ["westville"] },
  { name: "Region of Queens Municipality", county: "Queens", rate: 0.015, aliases: ["queens", "region of queens", "liverpool"] },
  { name: "Municipality of the County of Richmond", county: "Richmond", rate: 0.015, aliases: ["richmond", "richmond county"] },
  { name: "Municipality of the District of Barrington", county: "Shelburne", rate: 0.015, aliases: ["barrington", "district of barrington"] },
  { name: "Municipality of the District of Shelburne", county: "Shelburne", rate: 0.015, aliases: ["shelburne county", "district of shelburne", "municipality of shelburne"] },
  { name: "Town of Clark's Harbour", county: "Shelburne", rate: 0.01, aliases: ["clarks harbour", "clark's harbour"] },
  { name: "Town of Lockeport", county: "Shelburne", rate: 0.015, aliases: ["lockeport"] },
  { name: "Town of Shelburne", county: "Shelburne", rate: 0.015, aliases: ["shelburne", "town of shelburne"] },
  { name: "Municipality of the County of Victoria", county: "Victoria", rate: 0.015, aliases: ["victoria county", "county of victoria", "baddeck"] },
  { name: "Municipality of the District of Argyle", county: "Yarmouth", rate: 0.01, aliases: ["argyle", "district of argyle"] },
  { name: "Municipality of the District of Yarmouth", county: "Yarmouth", rate: 0.01, aliases: ["yarmouth county", "district of yarmouth", "municipality of yarmouth"] },
  { name: "Town of Yarmouth", county: "Yarmouth", rate: 0.01, aliases: ["yarmouth", "town of yarmouth"] },
] as const;

export const NS_MUNICIPALITY_COUNT = NS_MUNICIPALITIES.length;

function normalizeMunicipality(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/\./g, "")
    .replace(/\s+/g, " ");
}

const LOOKUP = new Map<string, NsMunicipality>();
for (const municipality of NS_MUNICIPALITIES) {
  LOOKUP.set(normalizeMunicipality(municipality.name), municipality);
  for (const alias of municipality.aliases) {
    LOOKUP.set(normalizeMunicipality(alias), municipality);
  }
}

export function findNsMunicipality(value: string | undefined | null): NsMunicipality | null {
  if (!value?.trim()) return null;
  return LOOKUP.get(normalizeMunicipality(value)) ?? null;
}

export function deedTransferRateForMunicipality(value: string | undefined | null): { municipality: string; rate: number; matched: boolean } {
  const found = findNsMunicipality(value);
  if (found) return { municipality: found.name, rate: found.rate, matched: true };
  const fallback = value?.trim() || "Halifax Regional Municipality";
  const hrm = findNsMunicipality("Halifax Regional Municipality");
  return { municipality: fallback, rate: hrm?.rate ?? 0.015, matched: false };
}

export function usesGreaterOfPriceOrAssessment(municipality: string): boolean {
  return findNsMunicipality(municipality)?.name === "Halifax Regional Municipality";
}
