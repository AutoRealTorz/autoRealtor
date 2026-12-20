import { headers } from "next/headers";

export function configuredAppUrl(): string | null {
  const value = process.env.APP_URL?.trim() || process.env.NEXT_PUBLIC_APP_URL?.trim();
  return value ? value.replace(/\/$/, "") : null;
}

export async function resolveAppUrl(): Promise<string> {
  const configured = configuredAppUrl();
  if (configured) return configured;
  try {
    const headerList = await headers();
    const host = headerList.get("x-forwarded-host")?.split(",")[0]?.trim() || headerList.get("host")?.trim();
    if (host) {
      const proto = headerList.get("x-forwarded-proto")?.split(",")[0]?.trim() || "http";
      return `${proto}://${host}`;
    }
  } catch {
    // Tests and scripts may call this outside a request.
  }
  return "http://localhost:3000";
}

export function emailVerifyUrl(token: string, origin: string): string {
  return `${origin.replace(/\/$/, "")}/verify-email/${token}`;
}
