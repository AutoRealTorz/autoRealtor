import { photosFor } from "@/lib/listings/photos";
import type { ListingPhoto } from "@/lib/listings/types";
import { parsePublicHttpUrl, sanitizePublicHttpUrl } from "@/lib/url-safety";
import { DDF_SOURCE, type DdfMedia, type DdfProperty, type MapResult, type MappedListingWrite } from "./types";

const PHOTO_TONES = ["#1b4332", "#143528", "#2d6a4f", "#0e2419", "#3d5a4c", "#245c45"];
const HRM_CITIES = new Set([
  "halifax",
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
]);

export type MapPropertyOptions = {
  now?: Date;
  province?: string;
  officeName?: string | null;
  existingSlug?: string | null;
};

export function mapDdfProperty(property: DdfProperty, options: MapPropertyOptions = {}): MapResult {
  const listingKey = text(property.ListingKey);
  if (!listingKey) return { ok: false, reason: "missing ListingKey" };

  if (property.InternetEntireListingDisplayYN === false) {
    return { ok: false, reason: "InternetEntireListingDisplayYN is false", listingKey };
  }

  const province = normalizeProvince(property.StateOrProvince) ?? "NS";
  const wantedProvince = (options.province ?? "NS").toUpperCase();
  if (province !== wantedProvince) {
    return { ok: false, reason: `province ${province} is outside ${wantedProvince}`, listingKey };
  }

  const price = integer(property.ListPrice);
  if (price === null || price <= 0) {
    return { ok: false, reason: "missing ListPrice", listingKey };
  }

  const address = listingAddress(property);
  if (!address) return { ok: false, reason: "missing address", listingKey };

  const lat = finite(property.Latitude);
  const lng = finite(property.Longitude);
  if (lat === null || lng === null) {
    return { ok: false, reason: "missing coordinates", listingKey };
  }

  const now = options.now ?? new Date();
  const city = text(property.City) ?? "Halifax";
  const neighbourhood = text(property.CityRegion) ?? text(property.SubdivisionName) ?? city;
  const brokerage =
    text(options.officeName) ??
    text(property.ListOfficeName) ??
    text(property.OfficeName) ??
    "Listing brokerage unavailable";
  const listedAt = parseDate(property.OnMarketDate) ?? parseDate(property.ListingContractDate) ?? parseDate(property.OriginalEntryTimestamp) ?? now;
  const modifiedAt = parseDate(property.ModificationTimestamp);
  const propertyType = mapPropertyType(property);
  const slug = options.existingSlug?.trim() || slugFor(address, listingKey);
  const mls = text(property.ListingId) ?? `DDF-${listingKey}`;
  const photos = mapPhotos(property.Media, slug, propertyType);
  const features = collectFeatures(property);

  const listing: MappedListingWrite = {
    slug,
    address,
    neighbourhood,
    city,
    province,
    postalCode: formatPostalCode(property.PostalCode) ?? "NS",
    municipality: municipalityFor(city),
    price,
    beds: finite(property.BedroomsTotal) ?? 0,
    baths: bathsFor(property),
    sqft: integer(property.LivingArea) ?? integer(property.BuildingAreaTotal) ?? 0,
    lotSqft: lotSqft(property),
    propertyType,
    yearBuilt: integer(property.YearBuilt) ?? 0,
    description: text(property.PublicRemarks) ?? `${address} listing from a CREA DDF feed after brokerage approval.`,
    fakeMlsNumber: mls,
    featured: false,
    status: mapStatus(property.StandardStatus),
    lat,
    lng,
    taxesAnnual: integer(property.TaxAnnualAmount) ?? 0,
    assessmentValue: 0,
    daysOnMarket: integer(property.DaysOnMarket) ?? daysBetween(listedAt, now),
    listedAt,
    sellerBrokerage: brokerage,
    heating: joinList(property.Heating) ?? "Not listed",
    water: joinList(property.WaterSource) ?? "Not listed",
    sewer: joinList(property.Sewer) ?? "Not listed",
    parking: parkingFor(property),
    basement: joinList(property.Basement) ?? "Not listed",
    condoFees: condoFees(property),
    pidSample: text(property.ParcelNumber) ?? `DDF-${listingKey}`,
    photosJson: JSON.stringify(photos),
    featuresJson: JSON.stringify(features),
    assessmentHistoryJson: "[]",
    taxHistoryJson: "[]",
    priceHistoryJson: JSON.stringify([{ date: listedAt.toISOString().slice(0, 10), event: "Listed", price }]),
    source: DDF_SOURCE,
    externalSource: DDF_SOURCE,
    externalKey: listingKey,
    lastSyncedAt: now,
    listingBrokerage: brokerage,
    externalModifiedAt: modifiedAt,
    listingUrl: stripUtm(sanitizePublicHttpUrl(text(property.ListingURL))),
  };

  return { ok: true, listing };
}

export function mapStatus(status: string | null | undefined): string {
  const value = (status ?? "").trim().toLowerCase();
  if (!value || value === "active") return "ACTIVE";
  if (value.includes("pending") || value.includes("under contract") || value === "active under contract") {
    return "PENDING";
  }
  if (value.includes("conditional")) return "CONDITIONAL";
  if (value.includes("sold") || value.includes("closed")) return "SOLD";
  if (
    value.includes("expired") ||
    value.includes("withdrawn") ||
    value.includes("cancel") ||
    value.includes("hold") ||
    value.includes("off market") ||
    value.includes("incomplete")
  ) {
    return "INACTIVE";
  }
  return "INACTIVE";
}

export function mapPropertyType(property: DdfProperty): string {
  const raw = [property.PropertySubType, property.PropertyType, joinList(property.StructureType)]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  if (raw.includes("condo") || raw.includes("apartment")) return "Condo";
  if (raw.includes("mini") || raw.includes("mobile") || raw.includes("manufactured")) return "Mini home";
  if (raw.includes("town")) return "Townhouse";
  if (raw.includes("row")) return "Row house";
  if (raw.includes("semi")) return "Semi-detached";
  return "Detached";
}

function listingAddress(property: DdfProperty): string | null {
  if (property.InternetAddressDisplayYN === false) {
    const city = text(property.City);
    return city ? `Address withheld, ${city}` : "Address withheld";
  }
  const unparsed = text(property.UnparsedAddress);
  if (unparsed) return unparsed.split(",")[0]?.trim() || unparsed;
  const parts = [text(property.StreetNumber), text(property.StreetName), text(property.StreetSuffix), text(property.UnitNumber)]
    .filter(Boolean)
    .join(" ");
  return parts || null;
}

function mapPhotos(media: DdfMedia[] | null | undefined, slug: string, propertyType: string): Array<ListingPhoto & { url?: string }> {
  const photos = (media ?? [])
    .filter((item) => Boolean(sanitizePublicHttpUrl(text(item.MediaURL))))
    .sort((a, b) => {
      const preferred = Number(Boolean(b.PreferredPhotoYN)) - Number(Boolean(a.PreferredPhotoYN));
      if (preferred !== 0) return preferred;
      return (a.Order ?? 0) - (b.Order ?? 0);
    })
    .map((item, index) => ({
      id: text(item.MediaKey) ?? `${slug}-${index}`,
      label: text(item.LongDescription) ?? text(item.MediaCategory) ?? `Photo ${index + 1}`,
      tone: PHOTO_TONES[index % PHOTO_TONES.length],
      url: sanitizePublicHttpUrl(text(item.MediaURL)) ?? undefined,
    }));
  return photos.length > 0 ? photos : photosFor(slug, propertyType);
}

function collectFeatures(property: DdfProperty): string[] {
  return [
    joinList(property.Heating),
    joinList(property.WaterSource) ? `${joinList(property.WaterSource)} water` : null,
    joinList(property.Sewer),
    joinList(property.ParkingFeatures),
    joinList(property.Basement) ? `${joinList(property.Basement)} basement` : null,
  ].filter((value): value is string => Boolean(value));
}

function bathsFor(property: DdfProperty): number {
  const decimal = finite(property.BathroomsTotalDecimal);
  if (decimal !== null) return decimal;
  const whole = finite(property.BathroomsTotalInteger);
  if (whole !== null) return whole;
  const partial = finite(property.BathroomsPartial);
  return partial !== null ? partial * 0.5 : 0;
}

function lotSqft(property: DdfProperty): number | null {
  const area = finite(property.LotSizeArea);
  if (area === null) return null;
  const units = (property.LotSizeUnits ?? "Square Feet").toLowerCase();
  if (units.includes("acre")) return Math.round(area * 43560);
  if (units.includes("meter")) return Math.round(area * 10.7639);
  return Math.round(area);
}

function condoFees(property: DdfProperty): number | null {
  const fee = integer(property.AssociationFee);
  if (fee === null) return null;
  const frequency = (property.AssociationFeeFrequency ?? "Monthly").toLowerCase();
  if (frequency.includes("annual")) return Math.round(fee / 12);
  return fee;
}

function parkingFor(property: DdfProperty): string {
  const features = joinList(property.ParkingFeatures);
  if (features) return features;
  if (typeof property.ParkingTotal === "number") return `${property.ParkingTotal} space${property.ParkingTotal === 1 ? "" : "s"}`;
  return "Not listed";
}

function municipalityFor(city: string): string {
  return HRM_CITIES.has(city.trim().toLowerCase()) ? "Halifax Regional Municipality" : city;
}

function slugFor(address: string, listingKey: string): string {
  const base = address
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const suffix = listingKey.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(-10);
  return `${base || "listing"}-${suffix}`;
}

function formatPostalCode(value: string | null | undefined): string | null {
  const raw = text(value)?.toUpperCase().replace(/\s+/g, "") ?? null;
  if (!raw) return null;
  if (raw.length === 6) return `${raw.slice(0, 3)} ${raw.slice(3)}`;
  return raw;
}

function normalizeProvince(value: string | null | undefined): string | null {
  const raw = text(value);
  if (!raw) return null;
  if (raw.toLowerCase() === "nova scotia") return "NS";
  return raw.toUpperCase();
}

function stripUtm(url: string | null): string | null {
  const parsed = parsePublicHttpUrl(url);
  if (!parsed) return null;
  for (const key of [...parsed.searchParams.keys()]) {
    if (key.toLowerCase().startsWith("utm_")) parsed.searchParams.delete(key);
  }
  return parsed.toString();
}

function daysBetween(from: Date, to: Date): number {
  return Math.max(0, Math.round((to.getTime() - from.getTime()) / 86_400_000));
}

function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function joinList(value: string[] | string | null | undefined): string | null {
  if (Array.isArray(value)) {
    const joined = value.map((item) => item.trim()).filter(Boolean).join(", ");
    return joined || null;
  }
  return text(value);
}

function text(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function finite(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function integer(value: number | null | undefined): number | null {
  const number = finite(value);
  return number === null ? null : Math.round(number);
}
