import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import nsFixture from "./fixtures/ns-properties.json";
import type {
  DdfListingProvider,
  DdfODataPage,
  DdfOffice,
  DdfProperty,
  DdfReplicationIdentifier,
} from "./types";

export type DdfFixtureFile = {
  pageSize?: number;
  offices?: DdfOffice[];
  properties: DdfProperty[];
};

export const DEFAULT_FIXTURE_PATH = resolve(process.cwd(), "src/lib/ddf/fixtures/ns-properties.json");

export function loadDdfFixture(path?: string): DdfFixtureFile {
  const parsed = (path ? JSON.parse(readFileSync(path, "utf8")) : nsFixture) as DdfFixtureFile;
  if (!parsed || !Array.isArray(parsed.properties)) {
    throw new Error(`DDF fixture${path ? ` at ${path}` : ""} is missing a properties array.`);
  }
  return parsed;
}

export class FixtureDdfProvider implements DdfListingProvider {
  readonly id = "crea-ddf-fixture";
  private readonly properties = new Map<string, DdfProperty>();
  private readonly offices = new Map<string, string>();
  private readonly pageSize: number;

  constructor(fixture: DdfFixtureFile = loadDdfFixture()) {
    this.pageSize = Math.min(100, Math.max(1, fixture.pageSize ?? 2));
    for (const property of fixture.properties) {
      const key = property.ListingKey?.trim();
      if (key) this.properties.set(key, property);
    }
    for (const office of fixture.offices ?? []) {
      const key = office.OfficeKey?.trim();
      const name = office.OfficeName?.trim();
      if (key && name) this.offices.set(key, name);
    }
  }

  async *listReplication(options: { since?: Date | null; pageSize?: number } = {}) {
    yield* this.paginate(this.identifiers(options.since ?? null), options.pageSize);
  }

  async *listMasterKeys(options: { pageSize?: number } = {}) {
    yield* this.paginate(this.identifiers(null), options.pageSize);
  }

  async getProperty(listingKey: string): Promise<DdfProperty | null> {
    return this.properties.get(listingKey) ?? null;
  }

  async getOfficeName(officeKey: string): Promise<string | null> {
    return this.offices.get(officeKey) ?? null;
  }

  replaceProperties(properties: DdfProperty[]): void {
    this.properties.clear();
    for (const property of properties) {
      const key = property.ListingKey?.trim();
      if (key) this.properties.set(key, property);
    }
  }

  private identifiers(since: Date | null): DdfReplicationIdentifier[] {
    const rows: DdfReplicationIdentifier[] = [];
    for (const property of this.properties.values()) {
      const modified = property.ModificationTimestamp ?? null;
      if (since && modified && new Date(modified).getTime() <= since.getTime()) continue;
      rows.push({
        ListingKey: property.ListingKey,
        ModificationTimestamp: modified,
      });
    }
    rows.sort((a, b) => {
      const stamp = (a.ModificationTimestamp ?? "").localeCompare(b.ModificationTimestamp ?? "");
      if (stamp !== 0) return stamp;
      return (a.ListingKey ?? "").localeCompare(b.ListingKey ?? "");
    });
    return rows;
  }

  private async *paginate(
    rows: DdfReplicationIdentifier[],
    pageSize = this.pageSize,
  ): AsyncIterable<DdfODataPage<DdfReplicationIdentifier>> {
    const size = Math.min(100, Math.max(1, pageSize));
    if (rows.length === 0) {
      yield { value: [], nextLink: null };
      return;
    }
    for (let index = 0; index < rows.length; index += size) {
      const slice = rows.slice(index, index + size);
      const hasMore = index + size < rows.length;
      yield {
        value: slice,
        nextLink: hasMore ? `fixture://replication?skip=${index + size}` : null,
      };
    }
  }
}
