import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { DEMO_BANNER, IDX_DISCLAIMER, SAMPLE_LISTING_BANNER } from "./copy";
import { formatDaysOnMarket, listingPlaceLabel } from "./format";
import { isServerlessRuntime, vaultRoot } from "./storage/adapter";

describe("audit polish helpers", () => {
  it("labels sample listing places without repeating the same community name", () => {
    expect(listingPlaceLabel("Bedford", "Bedford")).toBe("Bedford");
    expect(listingPlaceLabel("South End", "Halifax")).toBe("South End · Halifax");
  });

  it("uses singular grammar for one day on market", () => {
    expect(formatDaysOnMarket(1)).toBe("1 day on market");
    expect(formatDaysOnMarket(6)).toBe("6 days on market");
  });

  it("keeps demo disclosures free of CREA trademark styling", () => {
    for (const text of [DEMO_BANNER, SAMPLE_LISTING_BANNER, IDX_DISCLAIMER]) {
      expect(text).not.toMatch(/REALTOR/i);
      expect(text).not.toMatch(/MLS®/);
      expect(text).not.toMatch(/autoRealtor/i);
    }
    expect(SAMPLE_LISTING_BANNER).toMatch(/sample/i);
    expect(IDX_DISCLAIMER).toMatch(/CREA DDF|Data Distribution Facility/);
  });

  it("uses a writable /tmp vault on serverless hosts", () => {
    expect(isServerlessRuntime({ VERCEL: "1" })).toBe(true);
    expect(isServerlessRuntime({})).toBe(false);
    const previous = process.env.GONDOVA_FORCE_TMP_VAULT;
    process.env.GONDOVA_FORCE_TMP_VAULT = "true";
    expect(vaultRoot().includes("gondova-vault")).toBe(true);
    if (previous === undefined) delete process.env.GONDOVA_FORCE_TMP_VAULT;
    else process.env.GONDOVA_FORCE_TMP_VAULT = previous;
  });

  it("ships robots and sitemap route modules", () => {
    expect(readFileSync(resolve("src/app/robots.ts"), "utf8")).toContain("sitemap.xml");
    expect(readFileSync(resolve("src/app/sitemap.ts"), "utf8")).toContain("PUBLIC_SITEMAP_PATHS");
    expect(readFileSync(resolve("src/lib/seo.ts"), "utf8")).toContain("/how-it-works");
  });
});
