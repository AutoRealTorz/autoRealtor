import type { HistoryPoint, ListingDetail, ListingPhoto, ListingSummary, PriceEvent } from "./types";

type ListingSummaryRow = {
  id: string;
  slug: string;
  address: string;
  neighbourhood: string;
  city: string;
  province: string;
  postalCode: string;
  municipality: string;
  price: number;
  beds: number;
  baths: number;
  sqft: number;
  lotSqft: number | null;
  propertyType: string;
  yearBuilt: number;
  fakeMlsNumber: string;
  featured: boolean;
  status: string;
  lat: number;
  lng: number;
  taxesAnnual: number;
  assessmentValue: number;
  daysOnMarket: number;
  listedAt: Date;
  sellerBrokerage: string;
  condoFees: number | null;
  photosJson: string;
  priceHistoryJson?: string;
};

type ListingRow = ListingSummaryRow & {
  description: string;
  heating: string;
  water: string;
  sewer: string;
  parking: string;
  basement: string;
  pidSample: string;
  featuresJson: string;
  assessmentHistoryJson: string;
  taxHistoryJson: string;
  priceHistoryJson: string;
  source: string;
};

export function toSummary(row: ListingSummaryRow): ListingSummary {
  return {
    id: row.id,
    slug: row.slug,
    address: row.address,
    neighbourhood: row.neighbourhood,
    city: row.city,
    province: row.province,
    postalCode: row.postalCode,
    municipality: row.municipality,
    price: row.price,
    beds: row.beds,
    baths: row.baths,
    sqft: row.sqft,
    lotSqft: row.lotSqft,
    propertyType: row.propertyType,
    yearBuilt: row.yearBuilt,
    fakeMlsNumber: row.fakeMlsNumber,
    featured: row.featured,
    status: row.status,
    lat: row.lat,
    lng: row.lng,
    taxesAnnual: row.taxesAnnual,
    assessmentValue: row.assessmentValue,
    daysOnMarket: row.daysOnMarket,
    listedAt: row.listedAt.toISOString(),
    sellerBrokerage: row.sellerBrokerage,
    condoFees: row.condoFees,
    photos: parseJson<ListingPhoto[]>(row.photosJson, []),
    priceHistory: parseJson<PriceEvent[]>(row.priceHistoryJson ?? "[]", []),
  };
}

export function toDetail(row: ListingRow): ListingDetail {
  return {
    ...toSummary(row),
    description: row.description,
    heating: row.heating,
    water: row.water,
    sewer: row.sewer,
    parking: row.parking,
    basement: row.basement,
    pidSample: row.pidSample,
    features: parseJson<string[]>(row.featuresJson, []),
    assessmentHistory: parseJson<HistoryPoint[]>(row.assessmentHistoryJson, []),
    taxHistory: parseJson<HistoryPoint[]>(row.taxHistoryJson, []),
    priceHistory: parseJson<PriceEvent[]>(row.priceHistoryJson, []),
    source: row.source,
  };
}

function parseJson<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}
