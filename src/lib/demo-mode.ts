/** Demo shortcuts and seeded passwords stay off unless this flag or a non-production runtime allows them. */
export function isDemoModeEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "true") return true;
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "false") return false;
  return process.env.NODE_ENV !== "production";
}
