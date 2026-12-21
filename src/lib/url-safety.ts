const MAX_NEXT_LENGTH = 512;
const CONTROL_OR_SPACE = /[\u0000-\u001F\u007F\s]/;
const PRIVATE_HOST_SUFFIXES = [".localhost", ".local", ".internal", ".lan", ".home", ".corp"];

export function safeNext(value: FormDataEntryValue | string | null | undefined): string | null {
  if (value == null) return null;
  let next = String(value).trim();
  if (!next || next.length > MAX_NEXT_LENGTH) return null;

  for (let i = 0; i < 3; i += 1) {
    try {
      const decoded = decodeURIComponent(next);
      if (decoded === next) break;
      next = decoded;
    } catch {
      return null;
    }
  }

  next = next.trim();
  if (!next.startsWith("/")) return null;
  if (next.startsWith("//") || next.startsWith("/\\")) return null;
  if (next.includes("\\") || next.includes("://")) return null;
  if (CONTROL_OR_SPACE.test(next)) return null;
  if (next.includes("//")) return null;

  const pathOnly = next.split(/[?#]/, 1)[0] ?? next;
  if (pathOnly.includes("@")) return null;
  if (!pathOnly.startsWith("/") || pathOnly.startsWith("//")) return null;
  if (pathOnly.includes("\\") || pathOnly.split("/").some((segment) => segment === ".." || segment === ".")) {
    return null;
  }
  return next;
}

export function isPrivateOrLocalHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/\.$/, "");
  if (!host) return true;
  if (host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "0.0.0.0") return true;
  if (PRIVATE_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))) return true;
  if (host === "metadata.google.internal" || host === "metadata" || host.endsWith(".internal")) return true;

  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const octets = ipv4.slice(1).map((part) => Number(part));
    if (octets.some((part) => part > 255)) return true;
    const [a, b] = octets;
    if (a === 10 || a === 127 || a === 0 || a === 255) return true;
    if (a === 169 && b === 254) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }

  if (host.includes(":")) {
    const compact = host.replace(/^\[|\]$/g, "");
    if (compact === "::1" || compact.startsWith("fc") || compact.startsWith("fd") || compact.startsWith("fe80")) {
      return true;
    }
  }
  return false;
}

export function parsePublicHttpUrl(raw: string | null | undefined): URL | null {
  const value = (raw ?? "").trim();
  if (!value) return null;
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return null;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
  if (parsed.username || parsed.password) return null;
  if (isPrivateOrLocalHostname(parsed.hostname)) return null;
  return parsed;
}

export function sanitizePublicHttpUrl(raw: string | null | undefined): string | null {
  const parsed = parsePublicHttpUrl(raw);
  return parsed ? parsed.toString() : null;
}

export function looksLikeUrl(value: string): boolean {
  return /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value.trim()) || value.trim().startsWith("//");
}

export function pastedListingAddressError(address: string): string | null {
  const value = address.trim();
  if (!looksLikeUrl(value)) return null;
  if (!parsePublicHttpUrl(value.startsWith("//") ? `https:${value}` : value)) {
    return "Paste a public http(s) listing link, or type the street address. Local, private, and script URLs are not accepted.";
  }
  return null;
}
