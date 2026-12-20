import { isDdfSyncEnabled, readDdfConfig } from "./config";
import { createDdfProvider } from "./provider";
import { skippedSyncResult, syncDdfListings } from "./sync";
import type { DdfSyncResult } from "./types";

export function parseDryRun(value: string | null | undefined): boolean {
  if (!value) return false;
  return ["1", "true", "yes"].includes(value.trim().toLowerCase());
}

export async function runConfiguredDdfSync(options: {
  dryRun?: boolean;
  fixture?: boolean;
  allowDisabledFixture?: boolean;
} = {}): Promise<DdfSyncResult> {
  const fixture = Boolean(options.fixture);
  if (!fixture && !isDdfSyncEnabled()) {
    return skippedSyncResult("DDF_SYNC_ENABLED is not true; demo listings were left unchanged.", options.dryRun);
  }
  if (!fixture && !readDdfConfig().clientId) {
    return skippedSyncResult("CREA DDF credentials are not configured.", options.dryRun);
  }

  const provider = createDdfProvider({ fixture });
  return syncDdfListings({
    provider,
    dryRun: options.dryRun,
    province: readDdfConfig().province,
  });
}
