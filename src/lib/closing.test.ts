import { describe, expect, it } from "vitest";
import { estimateClosingCosts, estimateMortgage } from "./closing";

describe("Nova Scotia closing and payment estimates", () => {
  it("charges HRM deed transfer tax at 1.5% of the greater of price or assessment", () => {
    const estimate = estimateClosingCosts({ price: 500_000, assessmentValue: 520_000, municipality: "Halifax Regional Municipality" });
    expect(estimate.deedTransferRate).toBe(0.015);
    expect(estimate.taxableAmount).toBe(520_000);
    expect(estimate.deedTransferTax).toBe(7_800);
    expect(estimate.total).toBeGreaterThan(estimate.deedTransferTax);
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
