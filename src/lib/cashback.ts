/** Default buy-side commission, as a percent of the purchase price. */
export const DEFAULT_BUY_SIDE_COMMISSION_PERCENT = 2.5;

/** Share of the buy-side commission returned to the buyer in this demo. */
export const CASHBACK_SHARE = 0.5;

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
 * Buyer cashback estimate: price × buy-side rate × 50%, rounded to the nearest cent.
 * `buySideRatePercent` is a percent, so 2.5 means 2.5%, not 2.5×.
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
  const cashback = roundCents(price * (buySideRatePercent / 100) * CASHBACK_SHARE);

  return { price, buySideRatePercent, commission, cashback };
}
