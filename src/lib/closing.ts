import {
  NS_DTT_SCHEDULE_NOTE,
  deedTransferRateForMunicipality,
  usesGreaterOfPriceOrAssessment,
} from "@/lib/ns-dtt";

/** HRM deed transfer tax is 1.5% of the greater of price or assessed value. Sample only. */
export const HRM_DEED_TRANSFER_RATE = 0.015;

export { NS_DTT_SCHEDULE_NOTE };

export type ClosingCostInput = {
  price: number;
  assessmentValue?: number;
  municipality?: string;
  firstTimeBuyer?: boolean;
};

export type ClosingCostEstimate = {
  price: number;
  taxableAmount: number;
  deedTransferRate: number;
  deedTransferTax: number;
  legalFees: number;
  titleInsurance: number;
  registration: number;
  inspection: number;
  total: number;
  municipality: string;
  municipalityMatched: boolean;
};

export type MortgageInput = {
  price: number;
  downPaymentPercent: number;
  annualRatePercent: number;
  amortizationYears: number;
  taxesAnnual: number;
  condoFees?: number | null;
  insuranceMonthly?: number;
};

export type MortgageEstimate = {
  price: number;
  downPayment: number;
  principal: number;
  monthlyPrincipalInterest: number;
  monthlyTax: number;
  monthlyInsurance: number;
  monthlyCondo: number;
  monthlyTotal: number;
};

function roundCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function deedTransferRateFor(municipality: string): number {
  return deedTransferRateForMunicipality(municipality).rate;
}

export function estimateClosingCosts(input: ClosingCostInput): ClosingCostEstimate {
  if (!Number.isFinite(input.price) || input.price < 0) {
    throw new Error("Price must be a non-negative number.");
  }
  const resolved = deedTransferRateForMunicipality(input.municipality?.trim() || "Halifax Regional Municipality");
  const municipality = resolved.municipality;
  const assessment = input.assessmentValue && input.assessmentValue > 0 ? input.assessmentValue : input.price;
  const taxableAmount = usesGreaterOfPriceOrAssessment(municipality) ? Math.max(input.price, assessment) : input.price;
  const deedTransferRate = resolved.rate;
  const deedTransferTax = roundCents(taxableAmount * deedTransferRate);
  const legalFees = 1850;
  const titleInsurance = 325;
  const registration = 100;
  const inspection = 575;
  const total = roundCents(deedTransferTax + legalFees + titleInsurance + registration + inspection);
  return {
    price: input.price,
    taxableAmount,
    deedTransferRate,
    deedTransferTax,
    legalFees,
    titleInsurance,
    registration,
    inspection,
    total,
    municipality,
    municipalityMatched: resolved.matched,
  };
}

export function estimateMortgage(input: MortgageInput): MortgageEstimate {
  if (!Number.isFinite(input.price) || input.price <= 0) {
    throw new Error("Price must be a positive number.");
  }
  if (input.downPaymentPercent < 0 || input.downPaymentPercent >= 100) {
    throw new Error("Down payment must be between 0 and 99 percent.");
  }
  if (input.annualRatePercent < 0 || input.annualRatePercent > 25) {
    throw new Error("Interest rate must be between 0 and 25 percent.");
  }
  if (input.amortizationYears < 1 || input.amortizationYears > 30) {
    throw new Error("Amortization must be between 1 and 30 years.");
  }

  const downPayment = roundCents(input.price * (input.downPaymentPercent / 100));
  const principal = roundCents(input.price - downPayment);
  const monthlyRate = input.annualRatePercent / 100 / 12;
  const payments = input.amortizationYears * 12;
  const monthlyPrincipalInterest =
    monthlyRate === 0
      ? roundCents(principal / payments)
      : roundCents((principal * monthlyRate) / (1 - (1 + monthlyRate) ** -payments));
  const monthlyTax = roundCents(input.taxesAnnual / 12);
  const monthlyInsurance = roundCents(input.insuranceMonthly ?? Math.max(85, input.price * 0.00018));
  const monthlyCondo = roundCents(input.condoFees ?? 0);
  const monthlyTotal = roundCents(monthlyPrincipalInterest + monthlyTax + monthlyInsurance + monthlyCondo);

  return {
    price: input.price,
    downPayment,
    principal,
    monthlyPrincipalInterest,
    monthlyTax,
    monthlyInsurance,
    monthlyCondo,
    monthlyTotal,
  };
}
