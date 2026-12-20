export const DDF_SOURCE = "crea-ddf";
export const DDF_SCOPE = "DDFApi_Read";
export const DEFAULT_DDF_API_URL = "https://ddfapi.realtor.ca/odata/v1";
export const DEFAULT_DDF_TOKEN_URL = "https://identity.crea.ca/connect/token";
export const DDF_PAGE_SIZE = 100;
export const DDF_TOKEN_SKEW_MS = 60_000;

export type DdfMedia = {
  MediaKey?: string | null;
  MediaURL?: string | null;
  MediaCategory?: string | null;
  LongDescription?: string | null;
  Order?: number | null;
  PreferredPhotoYN?: boolean | null;
};

export type DdfProperty = {
  ListingKey?: string | null;
  ListingId?: string | null;
  StandardStatus?: string | null;
  ListPrice?: number | null;
  UnparsedAddress?: string | null;
  StreetNumber?: string | null;
  StreetName?: string | null;
  StreetSuffix?: string | null;
  UnitNumber?: string | null;
  City?: string | null;
  CityRegion?: string | null;
  SubdivisionName?: string | null;
  StateOrProvince?: string | null;
  PostalCode?: string | null;
  Latitude?: number | null;
  Longitude?: number | null;
  BedroomsTotal?: number | null;
  BathroomsTotalInteger?: number | null;
  BathroomsTotalDecimal?: number | null;
  BathroomsPartial?: number | null;
  LivingArea?: number | null;
  BuildingAreaTotal?: number | null;
  LotSizeArea?: number | null;
  LotSizeUnits?: string | null;
  PropertyType?: string | null;
  PropertySubType?: string | null;
  StructureType?: string[] | string | null;
  YearBuilt?: number | null;
  PublicRemarks?: string | null;
  TaxAnnualAmount?: number | null;
  AssociationFee?: number | null;
  AssociationFeeFrequency?: string | null;
  Heating?: string[] | string | null;
  WaterSource?: string[] | string | null;
  Sewer?: string[] | string | null;
  ParkingFeatures?: string[] | string | null;
  ParkingTotal?: number | null;
  Basement?: string[] | string | null;
  ParcelNumber?: string | null;
  OriginalEntryTimestamp?: string | null;
  ListingContractDate?: string | null;
  OnMarketDate?: string | null;
  ModificationTimestamp?: string | null;
  DaysOnMarket?: number | null;
  ListOfficeKey?: string | null;
  ListOfficeName?: string | null;
  OfficeName?: string | null;
  ListAgentFullName?: string | null;
  ListingURL?: string | null;
  InternetEntireListingDisplayYN?: boolean | null;
  InternetAddressDisplayYN?: boolean | null;
  OriginatingSystemName?: string | null;
  Media?: DdfMedia[] | null;
};

export type DdfReplicationIdentifier = {
  ListingKey?: string | null;
  ModificationTimestamp?: string | null;
};

export type DdfODataPage<T> = {
  value: T[];
  nextLink: string | null;
};

export type DdfOffice = {
  OfficeKey?: string | null;
  OfficeName?: string | null;
};

export type MappedListingPhoto = {
  id: string;
  label: string;
  tone: string;
  url?: string;
};

export type MappedListingWrite = {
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
  description: string;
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
  heating: string;
  water: string;
  sewer: string;
  parking: string;
  basement: string;
  condoFees: number | null;
  pidSample: string;
  photosJson: string;
  featuresJson: string;
  assessmentHistoryJson: string;
  taxHistoryJson: string;
  priceHistoryJson: string;
  source: string;
  externalSource: string;
  externalKey: string;
  lastSyncedAt: Date;
  listingBrokerage: string;
  externalModifiedAt: Date | null;
  listingUrl: string | null;
};

export type MapSkip = {
  ok: false;
  reason: string;
  listingKey?: string;
};

export type MapSuccess = {
  ok: true;
  listing: MappedListingWrite;
};

export type MapResult = MapSuccess | MapSkip;

export type DdfSyncStats = {
  inserted: number;
  updated: number;
  deactivated: number;
  skipped: number;
  errors: number;
  unchanged: number;
  fetched: number;
};

export type DdfSyncError = {
  listingKey?: string;
  message: string;
};

export type DdfSyncResult = {
  ok: boolean;
  dryRun: boolean;
  provider: string;
  skippedRun: boolean;
  reason?: string;
  stats: DdfSyncStats;
  errors: DdfSyncError[];
  watermark: string | null;
  startedAt: string;
  finishedAt: string;
  runId: string | null;
};

export type DdfSyncOptions = {
  dryRun?: boolean;
  fixture?: boolean;
  province?: string;
  now?: Date;
  pageSize?: number;
  hydrateDelayMs?: number;
};

export interface DdfListingProvider {
  id: string;
  listReplication(options?: {
    since?: Date | null;
    pageSize?: number;
  }): AsyncIterable<DdfODataPage<DdfReplicationIdentifier>>;
  listMasterKeys(options?: { pageSize?: number }): AsyncIterable<DdfODataPage<DdfReplicationIdentifier>>;
  getProperty(listingKey: string): Promise<DdfProperty | null>;
  getOfficeName(officeKey: string): Promise<string | null>;
}

export function emptySyncStats(): DdfSyncStats {
  return {
    inserted: 0,
    updated: 0,
    deactivated: 0,
    skipped: 0,
    errors: 0,
    unchanged: 0,
    fetched: 0,
  };
}
