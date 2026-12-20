import { describe, expect, it } from "vitest";
import { detectNsMunicipality, estimateDeedTransferClosing, NS_MUNICIPALITIES } from "./deed-transfer";

describe("Nova Scotia municipal deed transfer tax", () => {
  it("covers all 49 municipalities on the July 2026 schedule", () => {
    expect(NS_MUNICIPALITIES).toHaveLength(49);
    expect(NS_MUNICIPALITIES.filter((item) => item.rate === 0.015)).toHaveLength(31);
    expect(NS_MUNICIPALITIES.filter((item) => item.rate === 0.0125)).toHaveLength(3);
    expect(NS_MUNICIPALITIES.filter((item) => item.rate === 0.01)).toHaveLength(15);
  });

  it("detects Halifax Regional Municipality from the listing municipality or an HRM city", () => {
    expect(detectNsMunicipality({ municipality: "Halifax Regional Municipality" }).rate).toBe(0.015);
    expect(detectNsMunicipality({ city: "Dartmouth" }).id).toBe("hrm");
    expect(detectNsMunicipality({ city: "Bedford" }).id).toBe("hrm");
  });

  it("detects East Hants, Truro, Cape Breton, and a 1.0% town", () => {
    expect(detectNsMunicipality({ municipality: "East Hants" }).id).toBe("east-hants");
    expect(detectNsMunicipality({ city: "Truro" }).rate).toBe(0.015);
    expect(detectNsMunicipality({ city: "Sydney" }).id).toBe("cbrm");
    expect(detectNsMunicipality({ city: "New Glasgow" }).rate).toBe(0.01);
    expect(detectNsMunicipality({ city: "Berwick" }).rate).toBe(0.0125);
  });

  it("charges HRM 1.5% of the purchase price", () => {
    const estimate = estimateDeedTransferClosing({
      price: 500_000,
      municipality: "Halifax Regional Municipality",
      city: "Halifax",
    });
    expect(estimate.deedTransferRate).toBe(0.015);
    expect(estimate.deedTransferTax).toBe(7_500);
  });

  it("lets the buyer override the detected municipality", () => {
    const estimate = estimateDeedTransferClosing({
      price: 400_000,
      municipality: "Halifax Regional Municipality",
      city: "Halifax",
      municipalityId: "new-glasgow",
    });
    expect(estimate.overridden).toBe(true);
    expect(estimate.deedTransferRate).toBe(0.01);
    expect(estimate.deedTransferTax).toBe(4_000);
  });

  it("subtracts estimated Gondova cashback from closing cash needed", () => {
    const estimate = estimateDeedTransferClosing({
      price: 500_000,
      municipality: "Halifax Regional Municipality",
      buySideRatePercent: 2.5,
    });
    expect(estimate.cashback).toBe(6_250);
    expect(estimate.closingCosts).toBe(7_500 + 1_850 + 325 + 100 + 575);
    expect(estimate.closingCashNeeded).toBe(estimate.closingCosts - 6_250);
    expect(estimate.cashbackOffset).toBe(6_250);
  });

  it("adds the 10% non-resident provincial deed transfer tax when requested", () => {
    const estimate = estimateDeedTransferClosing({
      price: 400_000,
      city: "Halifax",
      nonResident: true,
    });
    expect(estimate.nonResidentTax).toBe(40_000);
    expect(estimate.closingCosts).toBeGreaterThan(estimate.deedTransferTax + 40_000 - 1);
  });
});
