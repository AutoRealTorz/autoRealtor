import { estimateCashback, type CashbackEstimate } from "@/lib/cashback";

/** CMHC-insured purchases must be below this price. */
export const CMHC_MAX_INSURABLE_PRICE = 1_500_000;

/** Extra CMHC premium when an insured mortgage amortizes longer than 25 years. */
export const CMHC_EXTENDED_AMORTIZATION_SURCHARGE = 0.002;

export const DEFAULT_MORTGAGE_RATE_PERCENT = 4.89;
export const DEFAULT_DOWN_PAYMENT_PERCENT = 20;
export const DEFAULT_AMORTIZATION_YEARS = 25;

export type MortgagePaymentInput = {
  price: number;
  downPaymentAmount?: number;
  downPaymentPercent?: number;
  annualRatePercent: number;
  amortizationYears: number;
  taxesAnnual?: number;
  condoFees?: number | null;
  insuranceMonthly?: number;
  financeCmhcPremium?: boolean;
};

export type CmhcEstimate = {
  required: boolean;
  eligible: boolean;
  loanToValue: number;
  premiumRate: number;
  premium: number;
  reason: string | null;
};

export type BuyerMortgageEstimate = {
  price: number;
  downPayment: number;
  downPaymentPercent: number;
  minimumDownPayment: number;
  loanAmount: number;
  cmhc: CmhcEstimate;
  principal: number;
  monthlyPrincipalInterest: number;
  monthlyTax: number;
  monthlyInsurance: number;
  monthlyCondo: number;
  monthlyTotal: number;
  cashback: CashbackEstimate;
  cashbackClosingOffset: number;
};

function roundCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function assertFinite(value: number, label: string) {
  if (!Number.isFinite(value)) {
    throw new Error(`${label} must be a number.`);
  }
}

/** Canadian minimum down payment for a owner-occupied purchase. */
export function minimumDownPayment(price: number): number {
  assertFinite(price, "Price");
  if (price <= 0) throw new Error("Price must be a positive number.");
  if (price >= CMHC_MAX_INSURABLE_PRICE) return roundCents(price * 0.2);
  if (price <= 500_000) return roundCents(price * 0.05);
  return roundCents(500_000 * 0.05 + (price - 500_000) * 0.1);
}

export function resolveDownPayment(price: number, input: { downPaymentAmount?: number; downPaymentPercent?: number }): {
  amount: number;
  percent: number;
} {
  assertFinite(price, "Price");
  if (price <= 0) throw new Error("Price must be a positive number.");

  if (input.downPaymentAmount !== undefined) {
    assertFinite(input.downPaymentAmount, "Down payment");
    if (input.downPaymentAmount < 0 || input.downPaymentAmount >= price) {
      throw new Error("Down payment must be at least $0 and less than the purchase price.");
    }
    const amount = roundCents(input.downPaymentAmount);
    return { amount, percent: roundCents((amount / price) * 100) };
  }

  const percent = input.downPaymentPercent ?? DEFAULT_DOWN_PAYMENT_PERCENT;
  assertFinite(percent, "Down payment");
  if (percent < 0 || percent >= 100) {
    throw new Error("Down payment must be between 0 and 99 percent.");
  }
  return { amount: roundCents(price * (percent / 100)), percent: roundCents(percent) };
}

/**
 * CMHC premium rate on the loan amount.
 * 20%+ down is uninsured. Rates follow the published homeowner schedule.
 */
export function cmhcPremiumRate(loanToValue: number, amortizationYears: number): number {
  if (loanToValue <= 0.8) return 0;
  let rate = 0;
  if (loanToValue <= 0.85) rate = 0.028;
  else if (loanToValue <= 0.9) rate = 0.031;
  else if (loanToValue <= 0.95) rate = 0.04;
  else rate = 0.045;
  if (amortizationYears > 25) rate += CMHC_EXTENDED_AMORTIZATION_SURCHARGE;
  return rate;
}

export function estimateCmhc(input: {
  price: number;
  downPayment: number;
  amortizationYears: number;
}): CmhcEstimate {
  const loanAmount = roundCents(input.price - input.downPayment);
  const loanToValue = input.price > 0 ? loanAmount / input.price : 0;
  if (loanToValue <= 0.8) {
    return {
      required: false,
      eligible: true,
      loanToValue,
      premiumRate: 0,
      premium: 0,
      reason: null,
    };
  }
  if (input.price >= CMHC_MAX_INSURABLE_PRICE) {
    return {
      required: true,
      eligible: false,
      loanToValue,
      premiumRate: 0,
      premium: 0,
      reason: "CMHC insurance is not available at $1.5 million or more. A 20% down payment is required.",
    };
  }
  const minDown = minimumDownPayment(input.price);
  if (input.downPayment + 0.001 < minDown) {
    return {
      required: true,
      eligible: false,
      loanToValue,
      premiumRate: 0,
      premium: 0,
      reason: `Minimum down payment for this price is ${minDown.toFixed(2)}.`,
    };
  }
  const premiumRate = cmhcPremiumRate(loanToValue, input.amortizationYears);
  return {
    required: true,
    eligible: true,
    loanToValue,
    premiumRate,
    premium: roundCents(loanAmount * premiumRate),
    reason: null,
  };
}

/** Canadian fixed mortgages compound semi-annually, not in advance. */
export function canadianMonthlyRate(annualRatePercent: number): number {
  assertFinite(annualRatePercent, "Interest rate");
  if (annualRatePercent < 0 || annualRatePercent > 25) {
    throw new Error("Interest rate must be between 0 and 25 percent.");
  }
  if (annualRatePercent === 0) return 0;
  return (1 + annualRatePercent / 100 / 2) ** (1 / 6) - 1;
}

export function monthlyPrincipalAndInterest(principal: number, annualRatePercent: number, amortizationYears: number): number {
  assertFinite(principal, "Principal");
  if (principal < 0) throw new Error("Principal must be a non-negative number.");
  if (!Number.isFinite(amortizationYears) || amortizationYears < 1 || amortizationYears > 30) {
    throw new Error("Amortization must be between 1 and 30 years.");
  }
  const payments = amortizationYears * 12;
  const monthlyRate = canadianMonthlyRate(annualRatePercent);
  if (principal === 0) return 0;
  if (monthlyRate === 0) return roundCents(principal / payments);
  return roundCents((principal * monthlyRate) / (1 - (1 + monthlyRate) ** -payments));
}

export function estimateBuyerMortgage(
  input: MortgagePaymentInput & { buySideRatePercent?: number },
): BuyerMortgageEstimate {
  if (!Number.isFinite(input.price) || input.price <= 0) {
    throw new Error("Price must be a positive number.");
  }
  if (input.amortizationYears !== 25 && input.amortizationYears !== 30 && (input.amortizationYears < 1 || input.amortizationYears > 30)) {
    throw new Error("Amortization must be between 1 and 30 years.");
  }

  const down = resolveDownPayment(input.price, input);
  const minDown = minimumDownPayment(input.price);
  const loanAmount = roundCents(input.price - down.amount);
  const cmhc = estimateCmhc({
    price: input.price,
    downPayment: down.amount,
    amortizationYears: input.amortizationYears,
  });
  const financePremium = input.financeCmhcPremium !== false;
  const principal = roundCents(loanAmount + (financePremium && cmhc.eligible ? cmhc.premium : 0));
  const monthlyPrincipalInterest = monthlyPrincipalAndInterest(principal, input.annualRatePercent, input.amortizationYears);
  const monthlyTax = roundCents((input.taxesAnnual ?? 0) / 12);
  const monthlyInsurance = roundCents(input.insuranceMonthly ?? Math.max(85, input.price * 0.00018));
  const monthlyCondo = roundCents(input.condoFees ?? 0);
  const monthlyTotal = roundCents(monthlyPrincipalInterest + monthlyTax + monthlyInsurance + monthlyCondo);
  const cashback = estimateCashback(input.price, input.buySideRatePercent);

  return {
    price: input.price,
    downPayment: down.amount,
    downPaymentPercent: down.percent,
    minimumDownPayment: minDown,
    loanAmount,
    cmhc,
    principal,
    monthlyPrincipalInterest,
    monthlyTax,
    monthlyInsurance,
    monthlyCondo,
    monthlyTotal,
    cashback,
    cashbackClosingOffset: cashback.cashback,
  };
}
