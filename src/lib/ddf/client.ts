import { readDdfConfig, type DdfRuntimeConfig } from "./config";
import { fetchJsonWithRetry, DdfHttpError, sleep } from "./http";
import {
  buildODataQuery,
  modifiedAfterFilter,
  odataKeyPath,
  readNextLink,
  readODataValue,
  replicationPath,
  resolveODataUrl,
} from "./odata";
import { DdfTokenClient, type FetchLike } from "./oauth";
import type {
  DdfListingProvider,
  DdfODataPage,
  DdfOffice,
  DdfProperty,
  DdfReplicationIdentifier,
} from "./types";

type ODataListPayload<T> = {
  value?: T[];
  "@odata.nextLink"?: string;
};

export class LiveDdfClient implements DdfListingProvider {
  readonly id = "crea-ddf-live";
  private readonly officeNames = new Map<string, string | null>();
  private readonly tokens: DdfTokenClient;

  constructor(
    private readonly options: {
      config?: DdfRuntimeConfig;
      fetchImpl?: FetchLike;
      tokenClient?: DdfTokenClient;
      hydrateDelayMs?: number;
    } = {},
  ) {
    const config = options.config ?? readDdfConfig();
    if (!config.clientId || !config.clientSecret) {
      throw new Error("CREA DDF client credentials are not configured.");
    }
    this.tokens =
      options.tokenClient ??
      new DdfTokenClient({
        tokenUrl: config.tokenUrl,
        clientId: config.clientId,
        clientSecret: config.clientSecret,
        fetchImpl: options.fetchImpl,
      });
  }

  private config(): DdfRuntimeConfig {
    return this.options.config ?? readDdfConfig();
  }

  listReplication(options: { since?: Date | null; pageSize?: number } = {}) {
    return this.paginateReplication(options);
  }

  async *listMasterKeys(options: { pageSize?: number } = {}) {
    yield* this.paginateReplication({ pageSize: options.pageSize, since: null });
  }

  async getProperty(listingKey: string): Promise<DdfProperty | null> {
    if (this.options.hydrateDelayMs) await sleep(this.options.hydrateDelayMs);
    try {
      return await this.getJson<DdfProperty>(odataKeyPath("Property", listingKey));
    } catch (error) {
      if (error instanceof DdfHttpError && error.status === 404) return null;
      throw error;
    }
  }

  async getOfficeName(officeKey: string): Promise<string | null> {
    if (this.officeNames.has(officeKey)) return this.officeNames.get(officeKey) ?? null;
    try {
      const office = await this.getJson<DdfOffice>(odataKeyPath("Office", officeKey));
      const name = office.OfficeName?.trim() || null;
      this.officeNames.set(officeKey, name);
      return name;
    } catch (error) {
      if (error instanceof DdfHttpError && error.status === 404) {
        this.officeNames.set(officeKey, null);
        return null;
      }
      throw error;
    }
  }

  private async *paginateReplication(options: {
    since?: Date | null;
    pageSize?: number;
  }): AsyncIterable<DdfODataPage<DdfReplicationIdentifier>> {
    const config = this.config();
    const query = buildODataQuery({
      $select: "ListingKey,ModificationTimestamp",
      $orderby: "ModificationTimestamp asc,ListingKey asc",
      $filter: options.since ? modifiedAfterFilter(options.since.toISOString()) : undefined,
    });
    let next: string | null = `${replicationPath(config.destinationId)}${query}`;

    while (next) {
      const payload = await this.getJson<ODataListPayload<DdfReplicationIdentifier>>(next);
      const page: DdfODataPage<DdfReplicationIdentifier> = {
        value: readODataValue<DdfReplicationIdentifier>(payload),
        nextLink: readNextLink(payload),
      };
      yield page;
      next = page.nextLink;
    }
  }

  private async getJson<T>(pathOrUrl: string): Promise<T> {
    const config = this.config();
    const url = resolveODataUrl(config.apiUrl, pathOrUrl);
    return fetchJsonWithRetry<T>({
      url,
      fetchImpl: this.options.fetchImpl,
      headers: async () => ({ Authorization: `Bearer ${await this.tokens.getAccessToken()}` }),
      onUnauthorized: async () => {
        this.tokens.clear();
        await this.tokens.getAccessToken(true);
      },
    });
  }
}
