/** Demo shortcuts and seeded passwords stay off unless this flag or a non-production runtime allows them. */
export function isDemoModeEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "true") return true;
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "false") return false;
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
