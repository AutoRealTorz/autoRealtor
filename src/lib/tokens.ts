import { createHash, randomBytes } from "node:crypto";

export function newUnsubscribeToken(): string {
  return randomBytes(18).toString("hex");
}

export function newClaimToken(): string {
  return randomBytes(24).toString("hex");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export const CLAIM_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
export const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;
export const EMAIL_VERIFY_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
export const PHONE_OTP_TTL_MS = 10 * 60 * 1000;
export const PHONE_OTP_MAX_ATTEMPTS = 5;
export const PHONE_PROOF_TTL_MS = 30 * 60 * 1000;
