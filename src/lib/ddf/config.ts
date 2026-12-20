import {
  DEFAULT_DDF_API_URL,
  DEFAULT_DDF_TOKEN_URL,
  DDF_PAGE_SIZE,
} from "./types";

export type DdfRuntimeConfig = {
  enabled: boolean;
  clientId: string | null;
  clientSecret: string | null;
  apiUrl: string;
  tokenUrl: string;
  destinationId: string | null;
  province: string;
  pageSize: number;
  fixturePath: string | null;
};

function trimEnv(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function isDdfSyncEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.DDF_SYNC_ENABLED?.trim().toLowerCase() === "true";
}

export function hasDdfCredentials(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(trimEnv(env.CREA_DDF_CLIENT_ID) && trimEnv(env.CREA_DDF_CLIENT_SECRET));
}

export function readDdfConfig(env: NodeJS.ProcessEnv = process.env): DdfRuntimeConfig {
  const pageSizeRaw = Number.parseInt(env.CREA_DDF_PAGE_SIZE ?? "", 10);
  return {
    enabled: isDdfSyncEnabled(env),
    clientId: trimEnv(env.CREA_DDF_CLIENT_ID),
    clientSecret: trimEnv(env.CREA_DDF_CLIENT_SECRET),
    apiUrl: (trimEnv(env.CREA_DDF_API_URL) ?? DEFAULT_DDF_API_URL).replace(/\/$/, ""),
    tokenUrl: trimEnv(env.CREA_DDF_TOKEN_URL) ?? DEFAULT_DDF_TOKEN_URL,
    destinationId: trimEnv(env.CREA_DDF_DESTINATION_ID),
    province: (trimEnv(env.CREA_DDF_PROVINCE) ?? "NS").toUpperCase(),
    pageSize: Number.isFinite(pageSizeRaw) ? Math.min(100, Math.max(1, pageSizeRaw)) : DDF_PAGE_SIZE,
    fixturePath: trimEnv(env.DDF_FIXTURE_PATH),
  };
}

export function ddfLiveReady(config: DdfRuntimeConfig = readDdfConfig()): boolean {
  return Boolean(config.clientId && config.clientSecret);
}
