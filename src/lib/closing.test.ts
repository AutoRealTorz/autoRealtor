import { describe, expect, it } from "vitest";
import { estimateClosingCosts, estimateMortgage } from "./closing";
import { NS_MUNICIPALITY_COUNT, deedTransferRateForMunicipality } from "./ns-dtt";

describe("Nova Scotia closing and payment estimates", () => {
  it("charges HRM deed transfer tax at 1.5% of the greater of price or assessment", () => {
    const estimate = estimateClosingCosts({ price: 500_000, assessmentValue: 520_000, municipality: "Halifax Regional Municipality" });
    expect(estimate.deedTransferRate).toBe(0.015);
    expect(estimate.taxableAmount).toBe(520_000);
    expect(estimate.deedTransferTax).toBe(7_800);
    expect(estimate.total).toBeGreaterThan(estimate.deedTransferTax);
  });

  it("uses the July 2026 rate for all 49 Nova Scotia municipalities", () => {
    expect(NS_MUNICIPALITY_COUNT).toBe(49);
    expect(deedTransferRateForMunicipality("Town of New Glasgow").rate).toBe(0.01);
    expect(deedTransferRateForMunicipality("Town of Berwick").rate).toBe(0.0125);
    expect(deedTransferRateForMunicipality("Cape Breton Regional Municipality").rate).toBe(0.015);
    const yarmouth = estimateClosingCosts({ price: 400_000, assessmentValue: 520_000, municipality: "Town of Yarmouth" });
    expect(yarmouth.deedTransferRate).toBe(0.01);
    expect(yarmouth.taxableAmount).toBe(400_000);
    expect(yarmouth.deedTransferTax).toBe(4_000);
  });

  it("estimates a monthly payment with tax and insurance", () => {
    const estimate = estimateMortgage({
      price: 500_000,
      downPaymentPercent: 20,
      annualRatePercent: 5,
      amortizationYears: 25,
      taxesAnnual: 4_800,
    });
    expect(estimate.downPayment).toBe(100_000);
    expect(estimate.principal).toBe(400_000);
    expect(estimate.monthlyPrincipalInterest).toBeGreaterThan(2_000);
    expect(estimate.monthlyTax).toBe(400);
    expect(estimate.monthlyTotal).toBeGreaterThan(estimate.monthlyPrincipalInterest);
  });
});
