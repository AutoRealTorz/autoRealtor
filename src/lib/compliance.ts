import {
  CASHBACK_SHARE_PERCENT,
  DEFAULT_BUY_SIDE_COMMISSION_PERCENT,
  estimateCashback,
} from "@/lib/cashback";

export const FINTRAC_STATUS = {
  NOT_STARTED: "NOT_STARTED",
  IN_PROGRESS: "IN_PROGRESS",
  VERIFIED: "VERIFIED",
  FAILED: "FAILED",
} as const;

export const CONDITION_KINDS = [
  { kind: "OFFER_PRICE", label: "Offer price recorded" },
  { kind: "DEPOSIT", label: "Deposit" },
  { kind: "FINANCING", label: "Financing condition" },
  { kind: "INSPECTION", label: "Home inspection condition" },
  { kind: "DISCLOSURE", label: "Property disclosure" },
  { kind: "LAWYER_REVIEW", label: "Lawyer review" },
  { kind: "CLOSING", label: "Closing date" },
] as const;

export type RebateSchedule = {
  listPrice: number;
  buySideRatePercent: number;
  buyerSharePercent: number;
  estimatedRebate: number;
  paidByBrokerageIfOver500: true;
  terms: string[];
};

export const BBA_PREVIEW_TEXT = [
  "Buyer Designated Brokerage Agreement (sample preview, not NSREC Form 301).",
  "The buyer asks Keller Williams Select Realty to represent them as a buyer client.",
  "Remuneration, including any cooperating commission, is disclosed in writing before this agreement is signed.",
  "The written commission rebate schedule is attached to this agreement.",
].join(" ");

export const WWREI_ACCEPTANCE_TEXT =
  "I acknowledge the Working With the Real Estate Industry disclosure and that agency is addressed before representation continues on this file.";

export const REBATE_SCHEDULE_TERMS = [
  "The rebate is an estimate of 25% of the buy-side commission unless the signed schedule says otherwise.",
  "Details are in writing, and the broker or managing associate broker must approve the rebate in writing, before any agreement is signed.",
  "Any rebate over $500 is a remuneration rebate and must be paid by the brokerage, not the salesperson.",
  "The rebate is paid only to a party to the transaction, after closing and receipt of commission by the brokerage.",
  "If the deal does not close, no rebate is paid.",
] as const;

export const PARTNER_REFERRAL_CONSENT_TEXT =
  "I consent to Gondova sharing my name, contact details, and this property address with the selected Nova Scotia partner so they can contact me about this referral. I can withdraw this consent. No referral fee is charged in this demo.";

export function buildRebateSchedule(
  listPrice: number,
  buySideRatePercent = DEFAULT_BUY_SIDE_COMMISSION_PERCENT,
): RebateSchedule {
  const estimate = estimateCashback(listPrice, buySideRatePercent);
  return {
    listPrice,
    buySideRatePercent,
    buyerSharePercent: CASHBACK_SHARE_PERCENT,
    estimatedRebate: estimate.cashback,
    paidByBrokerageIfOver500: true,
    terms: [...REBATE_SCHEDULE_TERMS],
  };
}

export function defaultConditionDueDates(from: Date = new Date()): { kind: string; label: string; dueAt: Date; sortOrder: number }[] {
  return CONDITION_KINDS.map((item, index) => {
    const dueAt = new Date(from.getTime());
    dueAt.setUTCDate(dueAt.getUTCDate() + 3 + index * 2);
    return { kind: item.kind, label: item.label, dueAt, sortOrder: index };
  });
}

export function countdownLabel(dueAt: Date | null, now: Date = new Date()): string {
  if (!dueAt) return "No due date";
  const delta = dueAt.getTime() - now.getTime();
  const days = Math.ceil(delta / 86_400_000);
  if (delta < 0) return `${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} overdue`;
  if (days === 0) return "Due today";
  return `${days} day${days === 1 ? "" : "s"} left`;
}

export type ComplianceChecklist = {
  wwreiSigned: boolean;
  bbaSigned: boolean;
  rebateScheduleSigned: boolean;
  brokerRebateApproved: boolean;
  fintracVerified: boolean;
  complete: boolean;
};

export function complianceChecklist(file: {
  wwreiAcknowledgedAt: Date | null;
  bbaSignedAt: Date | null;
  rebateSignedAt: Date | null;
  brokerRebateApprovedAt: Date | null;
  fintracStatus: string;
}): ComplianceChecklist {
  const wwreiSigned = Boolean(file.wwreiAcknowledgedAt);
  const bbaSigned = Boolean(file.bbaSignedAt);
  const rebateScheduleSigned = Boolean(file.rebateSignedAt);
  const brokerRebateApproved = Boolean(file.brokerRebateApprovedAt);
  const fintracVerified = file.fintracStatus === FINTRAC_STATUS.VERIFIED;
  return {
    wwreiSigned,
    bbaSigned,
    rebateScheduleSigned,
    brokerRebateApproved,
    fintracVerified,
    complete: wwreiSigned && bbaSigned && rebateScheduleSigned && brokerRebateApproved && fintracVerified,
  };
}

/** FINTRAC records store vendor reference and status only. Reject anything that looks like a government ID payload. */
export function assertNoRawIdPayload(input: Record<string, unknown>): void {
  const banned = ["idNumber", "licenceNumber", "passport", "documentImage", "sin", "healthCard", "dateOfBirth", "dob"];
  for (const key of banned) {
    if (key in input && input[key]) {
      throw new Error("FINTRAC tracking stores verification status and a vendor reference only.");
    }
  }
}
