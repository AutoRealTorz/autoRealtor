import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { BROKERED_BY_LABEL, DEMO_BANNER, LICENSEE_LINE, PORTFOLIO_NOTE, SAMPLE_DATA_NOTE, SAMPLE_LISTINGS_NOTICE } from "./copy";

function pngSize(buffer: Buffer) {
  expect(buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))).toBe(true);
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

describe("official KW Select Realty logo asset", () => {
  it("ships the brokerage file unchanged at 1542 by 334", () => {
    const file = readFileSync(resolve("public/brand/kw-select-realty-white-grey.png"));
    expect(pngSize(file)).toEqual({ width: 1542, height: 334 });
    expect(createHash("sha256").update(file).digest("hex")).toBe(
      "3cc746440e8213034dd17c6c7e4d31bde9036ccd917b39b149af0b06bc51641f",
    );
  });

  it("keeps the required brokerage and sample-data wording", () => {
    expect(LICENSEE_LINE).toBe("Milan Gonda, licensed salesperson with Keller Williams Select Realty");
    expect(BROKERED_BY_LABEL).toBe("Brokered by");
    expect(DEMO_BANNER).toBe("Sample listings only, not for sale. Cashback is an estimate, not an offer.");
    expect(DEMO_BANNER).toContain("Cashback is an estimate, not an offer.");
    expect(SAMPLE_LISTINGS_NOTICE).toBe(
      "Sample listings only: these homes are not live inventory and are not for sale.",
    );
    expect(PORTFOLIO_NOTE).toContain("Not an official Keller Williams product.");
    expect(SAMPLE_DATA_NOTE).toBe(
      "Sample listings, ratings, and review counts are fictional. This is not a live listing feed.",
    );
  });

  it("places the Brokered by label between the Gondova and KW marks", () => {
    const lockup = readFileSync(resolve("src/components/brand-lockup.tsx"), "utf8");
    const header = lockup.slice(lockup.indexOf("export function HeaderBrandLockup"));
    const footer = lockup.slice(lockup.indexOf("export function FooterBrandLockup"));
    expect(header.indexOf("<GondovaLogo")).toBeGreaterThan(-1);
    expect(header.indexOf("<BrokeredByLabel")).toBeGreaterThan(header.indexOf("<GondovaLogo"));
    expect(header.indexOf("<KwSelectLogo")).toBeGreaterThan(header.indexOf("<BrokeredByLabel"));
    expect(footer.indexOf("<GondovaLogo")).toBeGreaterThan(-1);
    expect(footer.indexOf("<BrokeredByLabel")).toBeGreaterThan(footer.indexOf("<GondovaLogo"));
    expect(footer.indexOf("<KwSelectLogo")).toBeGreaterThan(footer.indexOf("<BrokeredByLabel"));
    expect(lockup).toContain('data-brokered-by');
    expect(lockup).toContain("BROKERED_BY_LABEL");
  });
});
