/** Optional published NSREC licence. Empty or unset values omit the field entirely. */
export function publishedNsrecLicenceNumber(
  env: Record<string, string | undefined> = process.env,
): string | null {
  const value = env.NEXT_PUBLIC_NSREC_LICENCE_NUMBER?.trim();
  return value ? value : null;
}

export function publicLicenceLabel(options: {
  storedLicence?: string | null;
  demoMode: boolean;
}): string | null {
  const published = publishedNsrecLicenceNumber();
  if (published) return published;
  if (options.demoMode && options.storedLicence?.trim()) {
    return options.storedLicence.trim();
  }
  return null;
}
