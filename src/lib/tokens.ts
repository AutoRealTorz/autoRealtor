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
