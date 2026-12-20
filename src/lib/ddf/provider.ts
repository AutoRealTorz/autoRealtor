import { LiveDdfClient } from "./client";
import { ddfLiveReady, readDdfConfig } from "./config";
import { FixtureDdfProvider, loadDdfFixture } from "./fixture-provider";
import type { DdfListingProvider } from "./types";

export function createDdfProvider(options: { fixture?: boolean; fixturePath?: string } = {}): DdfListingProvider {
  const config = readDdfConfig();
  if (options.fixture || process.env.DDF_PROVIDER === "fixture") {
    return new FixtureDdfProvider(loadDdfFixture(options.fixturePath ?? config.fixturePath ?? undefined));
  }
  if (!ddfLiveReady(config)) {
    throw new Error("CREA DDF credentials are missing. Set CREA_DDF_CLIENT_ID and CREA_DDF_CLIENT_SECRET, or run with fixture mode.");
  }
  return new LiveDdfClient({ config });
}
