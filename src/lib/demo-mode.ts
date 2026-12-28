function isVercelRuntime(): boolean {
  return Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
}

/**
 * Demo shortcuts and seeded passwords stay off unless this flag or a non-production runtime allows them.
 * Vercel preview and production stay locked even if NEXT_PUBLIC_DEMO_MODE is still true,
 * unless an operator sets GONDOVA_ALLOW_PRODUCTION_DEMO=true.
 */
export function isDemoModeEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "false") return false;
  if (isVercelRuntime() && process.env.GONDOVA_ALLOW_PRODUCTION_DEMO !== "true") return false;
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "true") return true;
  return process.env.NODE_ENV !== "production";
}

/**
 * Fictional matcher agents (Camille, Priya, Owen) are a local/dev seed only.
 * Production never displays them unless an operator sets the explicit flag.
 */
export function isFictionalAgentSeedEnabled(): boolean {
  if (process.env.GONDOVA_SEED_FICTIONAL_AGENTS === "true") return true;
  if (process.env.GONDOVA_SEED_FICTIONAL_AGENTS === "false") return false;
  return process.env.NODE_ENV !== "production";
}

/** True when a live MLS/DDF (or equivalent board) listing sync is configured. */
export function isLiveListingFeedActive(): boolean {
  return process.env.NEXT_PUBLIC_LIVE_LISTING_FEED === "true" || process.env.LIVE_LISTING_FEED === "true";
}

/**
 * Sample/seeded listings are shown unless a live feed is active.
 * Override with NEXT_PUBLIC_DEMO_LISTINGS=true|false.
 */
export function isDemoListingDataEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_DEMO_LISTINGS === "true") return true;
  if (process.env.NEXT_PUBLIC_DEMO_LISTINGS === "false") return false;
  return !isLiveListingFeedActive();
}
