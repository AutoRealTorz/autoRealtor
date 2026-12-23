import { describe, expect, it } from "vitest";
import {
  CASHBACK_SHARE,
  CASHBACK_SHARE_PERCENT,
  DEFAULT_BUY_SIDE_COMMISSION_PERCENT,
  estimateCashback,
} from "./cashback";

describe("estimateCashback", () => {
  it("uses a 2% buy-side rate and returns 25% of that commission", () => {
    const estimate = estimateCashback(500_000);
    expect(estimate.buySideRatePercent).toBe(2);
    expect(estimate.commission).toBe(10_000);
    expect(estimate.cashback).toBe(2_500);
  });

  it("defaults the rate to 2 percent and the share to 25 percent", () => {
    expect(DEFAULT_BUY_SIDE_COMMISSION_PERCENT).toBe(2);
    expect(CASHBACK_SHARE).toBe(0.25);
    expect(CASHBACK_SHARE_PERCENT).toBe(25);
    expect(estimateCashback(400_000).cashback).toBe(estimateCashback(400_000, 2).cashback);
  });

  it("honours an edited rate", () => {
    const estimate = estimateCashback(400_000, 2.5);
    expect(estimate.commission).toBe(10_000);
    expect(estimate.cashback).toBe(2_500);
  });

  it("returns zero when the price or the rate is zero", () => {
    expect(estimateCashback(0).cashback).toBe(0);
    expect(estimateCashback(650_000, 0).cashback).toBe(0);
    expect(estimateCashback(650_000, 0).commission).toBe(0);
  });

  it("rounds the 25% commission product to the nearest cent", () => {
    // Commission is rounded first: 333333 × 2% → 6666.66, 25% → 1666.67
    expect(estimateCashback(333_333).commission).toBe(6666.66);
    expect(estimateCashback(333_333).cashback).toBe(1666.67);
    expect(estimateCashback(333_333).cashback).toBe(Math.round(estimateCashback(333_333).commission * 25) / 100);
    // 199999 × 2% → 3999.98, 25% → 999.995 → 1000.00
    expect(estimateCashback(199_999).commission).toBe(3999.98);
    expect(estimateCashback(199_999).cashback).toBe(1000);
  });

  it("rejects a negative price, a rate above 100, and values that are not numbers", () => {
    expect(() => estimateCashback(-1)).toThrow(/Price/);
    expect(() => estimateCashback(100_000, -0.1)).toThrow(/rate/);
    expect(() => estimateCashback(100_000, 100.01)).toThrow(/rate/);
    expect(() => estimateCashback(Number.NaN)).toThrow(/Price/);
    expect(() => estimateCashback(100_000, Number.POSITIVE_INFINITY)).toThrow(/rate/);
  });

  it("allows a 100 percent rate and keeps the cashback at 25% of the commission", () => {
    const estimate = estimateCashback(1_000, 100);
    expect(estimate.commission).toBe(1_000);
    expect(estimate.cashback).toBe(250);
  });
});
