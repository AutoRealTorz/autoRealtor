export const DEFAULT_OFFER_TIMEOUT_MINUTES = 15;
export const OFFER_TIMEOUT_SETTING_KEY = "offerTimeoutMinutes";

export type EscalationAttempt = {
  realtorId: string;
  rank: number;
  outcome: string;
};

export type EscalationResult =
  | { action: "none" }
  | { action: "escalate"; nextRealtorId: string; timedOutRealtorId: string }
  | { action: "fallback"; timedOutRealtorId: string };

export function offerExpiry(from: Date, timeoutMinutes: number): Date {
  return new Date(from.getTime() + timeoutMinutes * 60_000);
}

export function isOfferExpired(expiresAt: Date | null | undefined, now: Date = new Date()): boolean {
  if (!expiresAt) return false;
  return expiresAt.getTime() <= now.getTime();
}

export function parseTimeoutMinutes(value: string | number | null | undefined): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed) || parsed < 1 || parsed > 24 * 60) return DEFAULT_OFFER_TIMEOUT_MINUTES;
  return Math.round(parsed);
}

export function nextEscalation(attempts: EscalationAttempt[], currentRealtorId: string | null): EscalationResult {
  if (!currentRealtorId) return { action: "fallback", timedOutRealtorId: "" };
  const ordered = [...attempts].sort((a, b) => a.rank - b.rank);
  const next = ordered.find((attempt) => attempt.outcome === "QUEUED");
  if (next) {
    return { action: "escalate", nextRealtorId: next.realtorId, timedOutRealtorId: currentRealtorId };
  }
  return { action: "fallback", timedOutRealtorId: currentRealtorId };
}

export function remainingOfferMs(expiresAt: Date | null | undefined, now: Date = new Date()): number {
  if (!expiresAt) return 0;
  return Math.max(0, expiresAt.getTime() - now.getTime());
}

export function formatRemaining(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
