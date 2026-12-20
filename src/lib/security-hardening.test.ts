import { describe, expect, it } from "vitest";
import { canAccessBuyerRecord, canAccessShowing, canAccessTransactionFile } from "./access-control";
import { isAllowedAppHost } from "./app-url";
import { passwordPolicyError } from "./password-policy";
import { clientIdentity, normalizeClientIp } from "./rate-limit";
import { timingSafeEqualText } from "./secret-compare";
import { contentSecurityPolicy, securityHeaders } from "./security-headers";
import { safeNext } from "./url-safety";
import {
  isPrivateOrLocalHostname,
  parsePublicHttpUrl,
  pastedListingAddressError,
  sanitizePublicHttpUrl,
} from "./url-safety";

describe("security headers", () => {
  it("sets the required browser isolation headers", () => {
    const headers = Object.fromEntries(securityHeaders({ NODE_ENV: "production" }).map((item) => [item.key, item.value]));
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["Permissions-Policy"]).toContain("camera=()");
    expect(headers["Strict-Transport-Security"]).toContain("max-age=63072000");
    expect(headers["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
    expect(headers["Content-Security-Policy"]).toContain("https://*.tile.openstreetmap.org");
    expect(headers["Content-Security-Policy"]).toContain("img-src");
  });

  it("omits HSTS outside production and keeps a practical CSP", () => {
    const headers = securityHeaders({ NODE_ENV: "development" });
    expect(headers.some((item) => item.key === "Strict-Transport-Security")).toBe(false);
    const csp = contentSecurityPolicy({});
    expect(csp).toContain("script-src 'self' 'unsafe-inline' 'unsafe-eval'");
    expect(csp).toContain("https://*.tile.openstreetmap.org");
    expect(csp).toContain("https:");
  });
});

describe("open redirect protection", () => {
  it("accepts only safe relative internal paths", () => {
    expect(safeNext("/buyer")).toBe("/buyer");
    expect(safeNext("/listings/south-end-harbourview")).toBe("/listings/south-end-harbourview");
    expect(safeNext("/login?next=/buyer")).toBe("/login?next=/buyer");
    expect(safeNext("https://evil.example")).toBeNull();
    expect(safeNext("//evil.example")).toBeNull();
    expect(safeNext("/\\evil.example")).toBeNull();
    expect(safeNext("/%2F%2Fevil.example")).toBeNull();
    expect(safeNext("/\\/\\evil.example")).toBeNull();
    expect(safeNext("javascript:alert(1)")).toBeNull();
    expect(safeNext("/\\tevil")).toBeNull();
    expect(safeNext("/buyer/../admin")).toBeNull();
    expect(safeNext("/@evil.example")).toBeNull();
  });
});

describe("listing URL safety", () => {
  it("allows public https listing links and rejects dangerous schemes or private hosts", () => {
    expect(parsePublicHttpUrl("https://www.realtor.ca/real-estate/1")?.hostname).toBe("www.realtor.ca");
    expect(sanitizePublicHttpUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizePublicHttpUrl("data:text/html,hi")).toBeNull();
    expect(parsePublicHttpUrl("http://127.0.0.1/admin")).toBeNull();
    expect(parsePublicHttpUrl("http://169.254.169.254/latest/meta-data")).toBeNull();
    expect(parsePublicHttpUrl("http://192.168.0.10/listing")).toBeNull();
    expect(parsePublicHttpUrl("http://10.0.0.8/listing")).toBeNull();
    expect(isPrivateOrLocalHostname("localhost")).toBe(true);
    expect(pastedListingAddressError("42 Imaginary Street")).toBeNull();
    expect(pastedListingAddressError("javascript:alert(1)")).toMatch(/public http/);
    expect(pastedListingAddressError("https://www.realtor.ca/real-estate/1")).toBeNull();
  });
});

describe("auth hardening helpers", () => {
  it("compares secrets in constant time and validates client IPs", () => {
    expect(timingSafeEqualText("abc", "abc")).toBe(true);
    expect(timingSafeEqualText("abc", "abd")).toBe(false);
    expect(timingSafeEqualText("abc", "abcd")).toBe(false);
    expect(normalizeClientIp("203.0.113.10")).toBe("203.0.113.10");
    expect(normalizeClientIp("not-an-ip")).toBeNull();
    expect(normalizeClientIp("999.1.1.1")).toBeNull();
    const headers = new Headers({ "x-forwarded-for": "spoofed, 10.0.0.1" });
    expect(clientIdentity(headers)).toBe("unknown");
    expect(clientIdentity(new Headers({ "x-forwarded-for": "198.51.100.20" }))).toBe("198.51.100.20");
    expect(clientIdentity(new Headers({ "x-real-ip": "198.51.100.21" }))).toBe("198.51.100.21");
    expect(passwordPolicyError("short")).toMatch(/8 and 72/);
    expect(passwordPolicyError("demo1234")).toBeNull();
    expect(isAllowedAppHost("gondova.ca")).toBe(true);
    expect(isAllowedAppHost("evil.example")).toBe(false);
  });
});

describe("IDOR and role guards", () => {
  const buyer = { userId: "buyer-1", role: "BUYER" as const };
  const otherBuyer = { userId: "buyer-2", role: "BUYER" as const };
  const realtor = { userId: "agent-1", role: "REALTOR" as const, realtorProfileId: "profile-1" };
  const otherRealtor = { userId: "agent-2", role: "REALTOR" as const, realtorProfileId: "profile-2" };
  const admin = { userId: "admin-1", role: "ADMIN" as const };

  it("allows showing and file access only for the owner, assigned agent, or admin", () => {
    const showing = { buyerId: "buyer-1", realtorId: "profile-1" };
    expect(canAccessShowing(buyer, showing)).toBe(true);
    expect(canAccessShowing(otherBuyer, showing)).toBe(false);
    expect(canAccessShowing(realtor, showing)).toBe(true);
    expect(canAccessShowing(otherRealtor, showing)).toBe(false);
    expect(canAccessShowing(admin, showing)).toBe(true);

    const file = { buyerId: "buyer-1", realtorId: "profile-1" };
    expect(canAccessTransactionFile(buyer, file)).toBe(true);
    expect(canAccessTransactionFile(otherBuyer, file)).toBe(false);
    expect(canAccessTransactionFile(realtor, file)).toBe(true);
    expect(canAccessTransactionFile(otherRealtor, file)).toBe(false);
    expect(canAccessBuyerRecord(buyer, "buyer-1")).toBe(true);
    expect(canAccessBuyerRecord(otherBuyer, "buyer-1")).toBe(false);
    expect(canAccessBuyerRecord(realtor, "buyer-1")).toBe(false);
  });
});
