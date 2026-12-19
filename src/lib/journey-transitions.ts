import { CASHBACK_STATUS, JOURNEY_MILESTONES, type JourneyMilestone } from "@/lib/domain";

export function nextJourneyMilestone(current: string): JourneyMilestone | null {
  const index = (JOURNEY_MILESTONES as readonly string[]).indexOf(current);
  if (index < 0 || index >= JOURNEY_MILESTONES.length - 1) return null;
  return JOURNEY_MILESTONES[index + 1] ?? null;
}

export function canAdvanceMilestone(current: string, requested: string): boolean {
  return nextJourneyMilestone(current) === requested;
}

export function canMarkCashbackPaid(input: {
  cashbackStatus: string;
  bbaSignedAt: Date | null;
  rebateSignedAt: Date | null;
  brokerRebateApprovedAt: Date | null;
  transactionStatus: string | null;
  closedAt: Date | null;
}): { ok: true } | { ok: false; error: string } {
  if (!input.bbaSignedAt || !input.rebateSignedAt) {
    return { ok: false, error: "The BBA and written rebate schedule must be signed before cashback can be paid." };
  }
  if (!input.brokerRebateApprovedAt || input.cashbackStatus !== CASHBACK_STATUS.APPROVED) {
    return { ok: false, error: "A broker must approve the rebate before cashback can be marked paid." };
  }
  if (input.transactionStatus !== "CLOSED" && !input.closedAt) {
    return { ok: false, error: "Cashback can be paid only after the transaction is closed." };
  }
  return { ok: true };
}
