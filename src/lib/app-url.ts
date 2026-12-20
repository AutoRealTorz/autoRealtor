import { headers } from "next/headers";

export function configuredAppUrl(): string | null {
  const value = process.env.APP_URL?.trim() || process.env.NEXT_PUBLIC_APP_URL?.trim();
  return value ? value.replace(/\/$/, "") : null;
}

export function isAllowedAppHost(host: string): boolean {
  const hostname = host.trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
  if (!hostname) return false;
  if (hostname === "localhost" || hostname === "127.0.0.1") return true;
  if (hostname === "gondova.ca" || hostname.endsWith(".gondova.ca")) return true;
  if (hostname === "gondova.com" || hostname.endsWith(".gondova.com")) return true;
  if (hostname.endsWith(".vercel.app")) return true;
  return false;
}

export async function resolveAppUrl(): Promise<string> {
  const configured = configuredAppUrl();
  if (configured) return configured;
  try {
    const headerList = await headers();
    const host = headerList.get("x-forwarded-host")?.split(",")[0]?.trim() || headerList.get("host")?.trim();
    if (host && isAllowedAppHost(host)) {
      const protoHeader = headerList.get("x-forwarded-proto")?.split(",")[0]?.trim();
      const proto = protoHeader === "https" || protoHeader === "http" ? protoHeader : "http";
      return `${proto}://${host}`;
    }
  } catch {
    // Tests and scripts may call this outside a request.
  }
  return process.env.NODE_ENV === "production" ? "https://gondova.ca" : "http://localhost:3000";
}

export function emailVerifyUrl(token: string, origin: string): string {
  return `${origin.replace(/\/$/, "")}/verify-email/${token}`;
}
