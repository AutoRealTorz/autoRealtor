import { describe, expect, it } from "vitest";
import { estimateCashback } from "./cashback";
import {
  canadianMonthlyRate,
  cmhcPremiumRate,
  estimateBuyerMortgage,
  estimateCmhc,
  minimumDownPayment,
  monthlyPrincipalAndInterest,
} from "./mortgage";

describe("minimum down payment", () => {
  it("uses 5% at or below $500,000", () => {
    expect(minimumDownPayment(400_000)).toBe(20_000);
    expect(minimumDownPayment(500_000)).toBe(25_000);
  });

  it("uses 5% of the first $500,000 plus 10% of the remainder", () => {
    expect(minimumDownPayment(600_000)).toBe(35_000);
    expect(minimumDownPayment(750_000)).toBe(50_000);
  });

  it("requires 20% at $1.5 million or more", () => {
    expect(minimumDownPayment(1_500_000)).toBe(300_000);
    expect(minimumDownPayment(1_600_000)).toBe(320_000);
  });
});

describe("CMHC mortgage default insurance", () => {
  it("charges 4.00% when the down payment is 5% to 9.99%", () => {
    expect(cmhcPremiumRate(0.95, 25)).toBe(0.04);
    const cmhc = estimateCmhc({ price: 500_000, downPayment: 25_000, amortizationYears: 25 });
    expect(cmhc.required).toBe(true);
    expect(cmhc.premiumRate).toBe(0.04);
    expect(cmhc.premium).toBe(19_000);
  });

  it("charges 3.10% at 10% down and 2.80% at 15% down", () => {
    expect(estimateCmhc({ price: 500_000, downPayment: 50_000, amortizationYears: 25 }).premium).toBe(13_950);
    expect(estimateCmhc({ price: 500_000, downPayment: 75_000, amortizationYears: 25 }).premium).toBe(11_900);
  });

  it("adds a 0.20% surcharge for a 30-year insured amortization", () => {
    const cmhc = estimateCmhc({ price: 500_000, downPayment: 25_000, amortizationYears: 30 });
    expect(cmhc.premiumRate).toBe(0.042);
    expect(cmhc.premium).toBe(19_950);
  });

  it("does not require CMHC at 20% down", () => {
    const cmhc = estimateCmhc({ price: 500_000, downPayment: 100_000, amortizationYears: 25 });
    expect(cmhc.required).toBe(false);
    expect(cmhc.premium).toBe(0);
  });

  it("rejects insured financing at $1.5 million", () => {
    const cmhc = estimateCmhc({ price: 1_500_000, downPayment: 150_000, amortizationYears: 25 });
    expect(cmhc.eligible).toBe(false);
    expect(cmhc.premium).toBe(0);
  });
});

describe("Canadian mortgage payments and Gondova cashback", () => {
  it("uses semi-annual compounding", () => {
    const monthly = canadianMonthlyRate(4.89);
    expect(monthly).toBeGreaterThan(0.004);
    expect(monthly).toBeLessThan(4.89 / 100 / 12);
  });

  it("computes a 25-year payment and adds the financed CMHC premium", () => {
    const estimate = estimateBuyerMortgage({
      price: 500_000,
      downPaymentPercent: 5,
      annualRatePercent: 4.89,
      amortizationYears: 25,
      taxesAnnual: 4_800,
    });
    expect(estimate.downPayment).toBe(25_000);
    expect(estimate.cmhc.premium).toBe(19_000);
    expect(estimate.principal).toBe(494_000);
    expect(estimate.monthlyPrincipalInterest).toBe(
      monthlyPrincipalAndInterest(494_000, 4.89, 25),
    );
    expect(estimate.monthlyTax).toBe(400);
    expect(estimate.monthlyTotal).toBeGreaterThan(estimate.monthlyPrincipalInterest);
  });

  it("returns 25% of the buy-side commission as cashback and closing-cost offset", () => {
    const estimate = estimateBuyerMortgage({
      price: 500_000,
      downPaymentPercent: 20,
      annualRatePercent: 5,
      amortizationYears: 25,
    });
    expect(estimate.cashback.buySideRatePercent).toBe(2);
    expect(estimate.cashback.cashback).toBe(estimateCashback(500_000).cashback);
    expect(estimate.cashback.cashback).toBe(2_500);
    expect(estimate.cashbackClosingOffset).toBe(2_500);
    expect(estimate.cmhc.premium).toBe(0);
  });

  it("accepts a dollar down payment", () => {
    const estimate = estimateBuyerMortgage({
      price: 400_000,
      downPaymentAmount: 80_000,
      annualRatePercent: 4.5,
      amortizationYears: 30,
    });
    expect(estimate.downPaymentPercent).toBe(20);
    expect(estimate.cmhc.premium).toBe(0);
  });
});
