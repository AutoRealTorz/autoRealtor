import { estimateCashback } from "@/lib/cashback";

export type NsMunicipality = {
  id: string;
  name: string;
  county: string;
  rate: number;
  aliases: string[];
};

/** Provincial schedule of municipal deed transfer tax rates, July 2026. */
export const NS_MUNICIPALITIES: NsMunicipality[] = [
  { id: "annapolis-county", name: "Municipality of the County of Annapolis", county: "Annapolis", rate: 0.015, aliases: ["annapolis county", "county of annapolis"] },
  { id: "annapolis-royal", name: "Town of Annapolis Royal", county: "Annapolis", rate: 0.015, aliases: ["annapolis royal"] },
  { id: "middleton", name: "Town of Middleton", county: "Annapolis", rate: 0.015, aliases: ["middleton"] },
  { id: "antigonish-county", name: "Municipality of the County of Antigonish", county: "Antigonish", rate: 0.01, aliases: ["antigonish county", "county of antigonish"] },
  { id: "antigonish-town", name: "Town of Antigonish", county: "Antigonish", rate: 0.015, aliases: ["antigonish"] },
  { id: "cbrm", name: "Cape Breton Regional Municipality", county: "Cape Breton", rate: 0.015, aliases: ["cape breton", "cbrm", "sydney", "glace bay", "new waterford", "north sydney", "sydney mines"] },
  { id: "colchester", name: "Municipality of Colchester", county: "Colchester", rate: 0.015, aliases: ["colchester"] },
  { id: "stewiacke", name: "Town of Stewiacke", county: "Colchester", rate: 0.01, aliases: ["stewiacke"] },
  { id: "truro", name: "Town of Truro", county: "Colchester", rate: 0.015, aliases: ["truro"] },
  { id: "cumberland", name: "Municipality of the County of Cumberland", county: "Cumberland", rate: 0.015, aliases: ["cumberland"] },
  { id: "amherst", name: "Town of Amherst", county: "Cumberland", rate: 0.015, aliases: ["amherst"] },
  { id: "oxford", name: "Town of Oxford", county: "Cumberland", rate: 0.015, aliases: ["oxford"] },
  { id: "clare", name: "Municipality of the District of Clare", county: "Digby", rate: 0.01, aliases: ["clare"] },
  { id: "digby-district", name: "Municipality of the District of Digby", county: "Digby", rate: 0.01, aliases: ["digby district", "district of digby"] },
  { id: "digby-town", name: "Town of Digby", county: "Digby", rate: 0.015, aliases: ["digby"] },
  { id: "guysborough", name: "Municipality of the District of Guysborough", county: "Guysborough", rate: 0.01, aliases: ["guysborough"] },
  { id: "st-marys", name: "Municipality of the District of St. Mary's", county: "Guysborough", rate: 0.0125, aliases: ["st. mary's", "st marys", "district of st. mary's"] },
  { id: "mulgrave", name: "Town of Mulgrave", county: "Guysborough", rate: 0.015, aliases: ["mulgrave"] },
  {
    id: "hrm",
    name: "Halifax Regional Municipality",
    county: "Halifax",
    rate: 0.015,
    aliases: [
      "halifax",
      "hrm",
      "dartmouth",
      "bedford",
      "sackville",
      "lower sackville",
      "waverley",
      "fall river",
      "cole harbour",
      "eastern passage",
      "timberlea",
      "hammonds plains",
      "tantallon",
      "spryfield",
    ],
  },
  { id: "east-hants", name: "Municipality of the District of East Hants", county: "Hants", rate: 0.015, aliases: ["east hants", "hants east", "elmsdale", "enfield", "lantz", "milford"] },
  { id: "west-hants", name: "West Hants Regional Municipality", county: "Hants", rate: 0.015, aliases: ["west hants", "windsor", "hantsport"] },
  { id: "inverness", name: "Municipality of the County of Inverness", county: "Inverness", rate: 0.015, aliases: ["inverness"] },
  { id: "port-hawkesbury", name: "Town of Port Hawkesbury", county: "Inverness", rate: 0.015, aliases: ["port hawkesbury"] },
  { id: "kings", name: "Municipality of the County of Kings", county: "Kings", rate: 0.015, aliases: ["kings county", "county of kings", "new minas"] },
  { id: "berwick", name: "Town of Berwick", county: "Kings", rate: 0.0125, aliases: ["berwick"] },
  { id: "kentville", name: "Town of Kentville", county: "Kings", rate: 0.015, aliases: ["kentville"] },
  { id: "wolfville", name: "Town of Wolfville", county: "Kings", rate: 0.015, aliases: ["wolfville"] },
  { id: "chester", name: "Municipality of the District of Chester", county: "Lunenburg", rate: 0.015, aliases: ["chester"] },
  { id: "lunenburg-district", name: "Municipality of the District of Lunenburg", county: "Lunenburg", rate: 0.0125, aliases: ["district of lunenburg", "lunenburg district"] },
  { id: "bridgewater", name: "Town of Bridgewater", county: "Lunenburg", rate: 0.015, aliases: ["bridgewater"] },
  { id: "lunenburg-town", name: "Town of Lunenburg", county: "Lunenburg", rate: 0.015, aliases: ["lunenburg"] },
  { id: "mahone-bay", name: "Town of Mahone Bay", county: "Lunenburg", rate: 0.015, aliases: ["mahone bay"] },
  { id: "pictou-county", name: "Municipality of the County of Pictou", county: "Pictou", rate: 0.01, aliases: ["pictou county", "county of pictou"] },
  { id: "new-glasgow", name: "Town of New Glasgow", county: "Pictou", rate: 0.01, aliases: ["new glasgow"] },
  { id: "pictou-town", name: "Town of Pictou", county: "Pictou", rate: 0.01, aliases: ["pictou"] },
  { id: "stellarton", name: "Town of Stellarton", county: "Pictou", rate: 0.01, aliases: ["stellarton"] },
  { id: "trenton", name: "Town of Trenton", county: "Pictou", rate: 0.01, aliases: ["trenton"] },
  { id: "westville", name: "Town of Westville", county: "Pictou", rate: 0.01, aliases: ["westville"] },
  { id: "queens", name: "Region of Queens Municipality", county: "Queens", rate: 0.015, aliases: ["queens", "liverpool"] },
  { id: "richmond", name: "Municipality of the County of Richmond", county: "Richmond", rate: 0.015, aliases: ["richmond"] },
  { id: "barrington", name: "Municipality of the District of Barrington", county: "Shelburne", rate: 0.015, aliases: ["barrington"] },
  { id: "shelburne-district", name: "Municipality of the District of Shelburne", county: "Shelburne", rate: 0.015, aliases: ["shelburne district", "district of shelburne"] },
  { id: "clarks-harbour", name: "Town of Clark's Harbour", county: "Shelburne", rate: 0.01, aliases: ["clark's harbour", "clarks harbour"] },
  { id: "lockeport", name: "Town of Lockeport", county: "Shelburne", rate: 0.015, aliases: ["lockeport"] },
  { id: "shelburne-town", name: "Town of Shelburne", county: "Shelburne", rate: 0.015, aliases: ["shelburne"] },
  { id: "victoria", name: "Municipality of the County of Victoria", county: "Victoria", rate: 0.015, aliases: ["victoria county", "baddeck"] },
  { id: "argyle", name: "Municipality of the District of Argyle", county: "Yarmouth", rate: 0.01, aliases: ["argyle"] },
  { id: "yarmouth-district", name: "Municipality of the District of Yarmouth", county: "Yarmouth", rate: 0.01, aliases: ["yarmouth district", "district of yarmouth"] },
  { id: "yarmouth-town", name: "Town of Yarmouth", county: "Yarmouth", rate: 0.01, aliases: ["yarmouth"] },
];

export const DEFAULT_LEGAL_FEES = 1850;
export const DEFAULT_TITLE_INSURANCE = 325;
export const DEFAULT_REGISTRATION = 100;
export const DEFAULT_INSPECTION = 575;
export const NS_NON_RESIDENT_DTT_RATE = 0.1;
export const DTT_SCHEDULE_LABEL = "Province of Nova Scotia municipal deed transfer tax schedule, July 2026";

export type DeedTransferEstimate = {
  price: number;
  municipality: NsMunicipality;
  detectedMunicipality: NsMunicipality;
  overridden: boolean;
  deedTransferRate: number;
  deedTransferTax: number;
  nonResidentTax: number;
  legalFees: number;
  titleInsurance: number;
  registration: number;
  inspection: number;
  closingCosts: number;
  cashback: number;
  closingCashNeeded: number;
  cashbackOffset: number;
};

function roundCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function normalizePlace(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/\s+/g, " ");
}

export function municipalityById(id: string): NsMunicipality | undefined {
  return NS_MUNICIPALITIES.find((item) => item.id === id);
}

export function detectNsMunicipality(input: { municipality?: string | null; city?: string | null }): NsMunicipality {
  const candidates = [input.municipality, input.city].filter((value): value is string => Boolean(value?.trim()));
  for (const candidate of candidates) {
    const key = normalizePlace(candidate);
    const exact = NS_MUNICIPALITIES.find((item) => normalizePlace(item.name) === key || item.id === key);
    if (exact) return exact;
    const alias = NS_MUNICIPALITIES.find((item) => item.aliases.some((entry) => key === entry || key.includes(entry)));
    if (alias) return alias;
  }
  return municipalityById("hrm")!;
}

export function estimateDeedTransferClosing(input: {
  price: number;
  municipality?: string | null;
  city?: string | null;
  municipalityId?: string | null;
  buySideRatePercent?: number;
  nonResident?: boolean;
  assessmentValue?: number;
  legalFees?: number;
  inspection?: number;
}): DeedTransferEstimate {
  if (!Number.isFinite(input.price) || input.price < 0) {
    throw new Error("Price must be a non-negative number.");
  }

  const detectedMunicipality = detectNsMunicipality({ municipality: input.municipality, city: input.city });
  const municipality = (input.municipalityId && municipalityById(input.municipalityId)) || detectedMunicipality;
  const deedTransferTax = roundCents(input.price * municipality.rate);
  const taxableForNonResident =
    input.assessmentValue && input.assessmentValue > input.price ? input.assessmentValue : input.price;
  const nonResidentTax = input.nonResident ? roundCents(taxableForNonResident * NS_NON_RESIDENT_DTT_RATE) : 0;
  const legalFees = input.legalFees ?? DEFAULT_LEGAL_FEES;
  const titleInsurance = DEFAULT_TITLE_INSURANCE;
  const registration = DEFAULT_REGISTRATION;
  const inspection = input.inspection ?? DEFAULT_INSPECTION;
  const closingCosts = roundCents(deedTransferTax + nonResidentTax + legalFees + titleInsurance + registration + inspection);
  const cashback = estimateCashback(input.price, input.buySideRatePercent).cashback;
  const closingCashNeeded = roundCents(Math.max(0, closingCosts - cashback));

  return {
    price: input.price,
    municipality,
    detectedMunicipality,
    overridden: municipality.id !== detectedMunicipality.id,
    deedTransferRate: municipality.rate,
    deedTransferTax,
    nonResidentTax,
    legalFees,
    titleInsurance,
    registration,
    inspection,
    closingCosts,
    cashback,
    closingCashNeeded,
    cashbackOffset: roundCents(Math.min(cashback, closingCosts)),
  };
}
