/** Default buy-side commission, as a percent of the purchase price. */
export const DEFAULT_BUY_SIDE_COMMISSION_PERCENT = 2;

/** Share of the buy-side commission returned to the buyer in this demo. */
export const CASHBACK_SHARE = 0.25;

/** Buyer cashback as a percent of the buy-side commission. */
export const CASHBACK_SHARE_PERCENT = 25;

export type CashbackEstimate = {
  price: number;
  buySideRatePercent: number;
  commission: number;
  cashback: number;
};

function roundCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Buyer cashback estimate: price × buy-side rate × 25%, rounded to the nearest cent.
 * `buySideRatePercent` is a percent, so 2 means 2%, not 2×.
 */
export function estimateCashback(
  price: number,
  buySideRatePercent: number = DEFAULT_BUY_SIDE_COMMISSION_PERCENT,
): CashbackEstimate {
  if (!Number.isFinite(price) || price < 0) {
    throw new Error("Price must be a non-negative number.");
  }
  if (!Number.isFinite(buySideRatePercent) || buySideRatePercent < 0 || buySideRatePercent > 100) {
    throw new Error("Buy-side commission rate must be a percentage from 0 to 100.");
  }

  const commission = roundCents(price * (buySideRatePercent / 100));
  const cashback = roundCents(commission * CASHBACK_SHARE);

  return { price, buySideRatePercent, commission, cashback };
}
