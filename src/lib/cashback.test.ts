import { describe, expect, it } from "vitest";
import { DEFAULT_BUY_SIDE_COMMISSION_PERCENT, estimateCashback } from "./cashback";

describe("estimateCashback", () => {
  it("uses a 2.5% buy-side rate and returns half of that commission", () => {
    const estimate = estimateCashback(500_000);
    expect(estimate.buySideRatePercent).toBe(2.5);
    expect(estimate.commission).toBe(12_500);
    expect(estimate.cashback).toBe(6_250);
  });

  it("defaults the rate to 2.5 percent", () => {
    expect(DEFAULT_BUY_SIDE_COMMISSION_PERCENT).toBe(2.5);
    expect(estimateCashback(400_000).cashback).toBe(estimateCashback(400_000, 2.5).cashback);
  });

  it("honours an edited rate", () => {
    const estimate = estimateCashback(400_000, 2);
    expect(estimate.commission).toBe(8_000);
    expect(estimate.cashback).toBe(4_000);
  });

  it("returns zero when the price or the rate is zero", () => {
    expect(estimateCashback(0).cashback).toBe(0);
    expect(estimateCashback(650_000, 0).cashback).toBe(0);
    expect(estimateCashback(650_000, 0).commission).toBe(0);
  });

  it("rounds the half-commission product to the nearest cent", () => {
    // Commission is rounded first: 333333 × 2.5% → 8333.33, half → 4166.67
    expect(estimateCashback(333_333).commission).toBe(8333.33);
    expect(estimateCashback(333_333).cashback).toBe(4166.67);
    expect(estimateCashback(333_333).cashback).toBe(Math.round(estimateCashback(333_333).commission * 50) / 100);
    // 199999 × 2.5% → 4999.98, half → 2499.99
    expect(estimateCashback(199_999).commission).toBe(4999.98);
    expect(estimateCashback(199_999).cashback).toBe(2499.99);
  });

  it("rejects a negative price, a rate above 100, and values that are not numbers", () => {
    expect(() => estimateCashback(-1)).toThrow(/Price/);
    expect(() => estimateCashback(100_000, -0.1)).toThrow(/rate/);
    expect(() => estimateCashback(100_000, 100.01)).toThrow(/rate/);
    expect(() => estimateCashback(Number.NaN)).toThrow(/Price/);
    expect(() => estimateCashback(100_000, Number.POSITIVE_INFINITY)).toThrow(/rate/);
  });

  it("allows a 100 percent rate and keeps the cashback at half", () => {
    const estimate = estimateCashback(1_000, 100);
    expect(estimate.commission).toBe(1_000);
    expect(estimate.cashback).toBe(500);
  });
});
