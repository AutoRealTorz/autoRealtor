import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { BUYER_LANDINGS } from "./buyer-landings";
import { isDemoModeEnabled, isFictionalAgentSeedEnabled } from "./demo-mode";
import { isFictionalAgentEmail, shouldDisplayRealtor } from "./fictional-agents";
import { publishedNsrecLicenceNumber, publicLicenceLabel } from "./licence";
import { SAMPLE_PARTNERS } from "./partners";
import { SERVICE_CATALOG } from "./services";
import { documentStorageBackend, s3StorageConfigured } from "./storage/adapter";
import { authorizeCronSecret } from "./cron-auth";
import { PUBLIC_SITEMAP_PATHS } from "./seo";

const envKeys = [
  "NEXT_PUBLIC_DEMO_MODE",
  "GONDOVA_ALLOW_PRODUCTION_DEMO",
  "GONDOVA_SEED_FICTIONAL_AGENTS",
  "VERCEL",
  "VERCEL_ENV",
  "NEXT_PUBLIC_NSREC_LICENCE_NUMBER",
  "BLOB_READ_WRITE_TOKEN",
  "AWS_ACCESS_KEY_ID",
  "AWS_SECRET_ACCESS_KEY",
  "AWS_ENDPOINT_URL_S3",
  "AWS_REGION",
  "S3_BUCKET",
  "CRON_SECRET",
] as const;

const previous = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
const previousNodeEnv = process.env.NODE_ENV;

afterEach(() => {
  for (const key of envKeys) {
    const value = previous[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  (process.env as Record<string, string | undefined>).NODE_ENV = previousNodeEnv;
});

describe("launch demo lockdown", () => {
  it("hides demo login on Vercel even when NEXT_PUBLIC_DEMO_MODE is still true", () => {
    process.env.NEXT_PUBLIC_DEMO_MODE = "true";
    process.env.VERCEL = "1";
    delete process.env.GONDOVA_ALLOW_PRODUCTION_DEMO;
    expect(isDemoModeEnabled()).toBe(false);
  });

  it("keeps fictional agents off in production unless the seed flag is set", () => {
    const env = process.env as Record<string, string | undefined>;
    env.NODE_ENV = "production";
    delete process.env.GONDOVA_SEED_FICTIONAL_AGENTS;
    expect(isFictionalAgentSeedEnabled()).toBe(false);
    expect(shouldDisplayRealtor("camille@demo.gondova.ca")).toBe(false);
    expect(isFictionalAgentEmail("priya@demo.gondova.ca")).toBe(true);
    expect(shouldDisplayRealtor("milan@demo.gondova.ca")).toBe(true);
  });
});

describe("NSREC licence display", () => {
  it("omits the licence when the env var is unset", () => {
    delete process.env.NEXT_PUBLIC_NSREC_LICENCE_NUMBER;
    expect(publishedNsrecLicenceNumber()).toBeNull();
    expect(publicLicenceLabel({ storedLicence: "SAMPLE-NS-2401", demoMode: false })).toBeNull();
  });

  it("renders a published licence when the env var is set", () => {
    process.env.NEXT_PUBLIC_NSREC_LICENCE_NUMBER = "  NS-TEST-1  ";
    expect(publishedNsrecLicenceNumber()).toBe("NS-TEST-1");
  });
});

describe("honest referral catalog", () => {
  it("does not name fictional inspectors, brokers, or law firms", () => {
    const blob = JSON.stringify({ SAMPLE_PARTNERS, SERVICE_CATALOG });
    expect(blob).not.toMatch(/Harbour & Hill|Sample Citadel|Sample Peninsula Mortgage|Atlantic Radon|Alex Reid/i);
    expect(SERVICE_CATALOG.every((service) => /request/i.test(service.providerName))).toBe(true);
  });
});

describe("document vault backend selection", () => {
  it("prefers Vercel Blob, then Neon/S3 AWS vars, then local disk", () => {
    delete process.env.BLOB_READ_WRITE_TOKEN;
    delete process.env.AWS_ACCESS_KEY_ID;
    delete process.env.AWS_SECRET_ACCESS_KEY;
    delete process.env.AWS_ENDPOINT_URL_S3;
    delete process.env.S3_BUCKET;
    expect(documentStorageBackend()).toBe("local");

    process.env.AWS_ACCESS_KEY_ID = "id";
    process.env.AWS_SECRET_ACCESS_KEY = "secret";
    process.env.AWS_ENDPOINT_URL_S3 = "https://example.storage.neon.tech";
    expect(s3StorageConfigured()).toBe(true);
    expect(documentStorageBackend()).toBe("s3");

    process.env.BLOB_READ_WRITE_TOKEN = "blob-token";
    expect(documentStorageBackend()).toBe("vercel-blob");
  });
});

describe("outbox cron auth", () => {
  it("rejects missing or wrong bearer tokens", () => {
    process.env.CRON_SECRET = "cron-secret-value";
    expect(authorizeCronSecret(new Request("https://gondova.ca/api/cron/outbox"))).toBe(false);
    expect(
      authorizeCronSecret(
        new Request("https://gondova.ca/api/cron/outbox", { headers: { authorization: "Bearer wrong" } }),
      ),
    ).toBe(false);
    expect(
      authorizeCronSecret(
        new Request("https://gondova.ca/api/cron/outbox", {
          headers: { authorization: "Bearer cron-secret-value" },
        }),
      ),
    ).toBe(true);
  });

  it("wires the secured outbox cron route and Vercel schedule", () => {
    const route = readFileSync(resolve("src/app/api/cron/outbox/route.ts"), "utf8");
    const vercel = readFileSync(resolve("vercel.json"), "utf8");
    expect(route).toContain("authorizeCronSecret");
    expect(route).toContain("drainOutbox");
    expect(vercel).toContain("/api/cron/outbox");
  });
});

describe("buyer landing compliance", () => {
  it("covers the requested communities and keeps cashback wording compliant", () => {
    expect(BUYER_LANDINGS.map((landing) => landing.slug)).toEqual([
      "halifax",
      "bedford",
      "dartmouth",
      "sackville",
      "waverley-fall-river",
      "military-relocation-halifax",
    ]);
    const military = BUYER_LANDINGS.find((landing) => landing.slug === "military-relocation-halifax");
    expect(military?.lede.indexOf("SIRVA")).toBeGreaterThan(-1);
    expect(military?.lede.indexOf("BGRS")).toBeGreaterThan(military?.lede.indexOf("SIRVA") ?? 0);
    const blob = BUYER_LANDINGS.flatMap((landing) => [
      landing.title,
      landing.description,
      landing.lede,
      ...landing.sections.map((section) => section.body),
      ...landing.faqs.flatMap((item) => [item.question, item.answer]),
    ]).join("\n");
    expect(blob).toMatch(/25% of the buy-side commission/);
    expect(blob).toMatch(/2%/);
    expect(blob).toMatch(/licensed real estate agent/);
    expect(blob).not.toMatch(/half of the buy-side|50% buy-side|2\.5%|a quarter of the commission/i);
    expect(blob).not.toMatch(/\bREALTORS?\b/);
    for (const landing of BUYER_LANDINGS) {
      expect(PUBLIC_SITEMAP_PATHS).toContain(landing.path);
    }
  });
});
