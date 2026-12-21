import { HALIFAX, zonedParts } from "@/lib/time";

export const IMPLIED_INQUIRY_MONTHS = 6;
export const QUIET_HOURS_START = 21 * 60; // 9:00 pm
export const QUIET_HOURS_END = 8 * 60; // 8:00 am

export const SENDER = {
  name: "Gondova",
  brokerage: "Keller Williams Select Realty",
  mailingAddress: "1791 Barrington Street, Halifax, NS B3J 3K9 (sample mailing address)",
  contactEmail: "hello@gondova.ca",
  contactPhone: "902-555-0100",
} as const;

export const EXPRESS_ALERT_CONSENT_TEXT =
  "I agree to receive saved-search alerts and marketing messages by email and SMS from Gondova, a program of Keller Williams Select Realty. I can unsubscribe at any time. This box is optional and is not required to book a showing.";

export const IMPLIED_INQUIRY_CONSENT_TEXT =
  "Showing inquiry recorded. Under CASL, an inquiry gives implied consent for related commercial messages for six months. Ongoing alerts and marketing still need express consent.";

export type ConsentSnapshot = {
  kind: string;
  consentType: string;
  purpose: string;
  expiresAt: Date | null;
  withdrawnAt: Date | null;
  createdAt: Date;
};

export function addMonths(date: Date, months: number): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + months;
  const day = date.getUTCDate();
  const hours = date.getUTCHours();
  const minutes = date.getUTCMinutes();
  const seconds = date.getUTCSeconds();
  const ms = date.getUTCMilliseconds();
  const targetYear = year + Math.floor(month / 12);
  const targetMonth = ((month % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  return new Date(Date.UTC(targetYear, targetMonth, Math.min(day, lastDay), hours, minutes, seconds, ms));
}

export function impliedInquiryExpiry(from: Date = new Date()): Date {
  return addMonths(from, IMPLIED_INQUIRY_MONTHS);
}

export function isQuietHours(at: Date, timeZone: string = HALIFAX): boolean {
  const minutes = zonedParts(at, timeZone).minutes;
  return minutes >= QUIET_HOURS_START || minutes < QUIET_HOURS_END;
}

export function isConsentActive(consent: ConsentSnapshot, now: Date = new Date()): boolean {
  if (consent.withdrawnAt) return false;
  if (consent.expiresAt && consent.expiresAt.getTime() <= now.getTime()) return false;
  return true;
}

export function hasExpressMarketingConsent(consents: ConsentSnapshot[], now: Date = new Date()): boolean {
  return consents.some(
    (consent) =>
      consent.consentType === "EXPRESS" &&
      (consent.purpose === "MARKETING" || consent.purpose === "ALERTS" || consent.kind === "MARKETING" || consent.kind === "ALERTS") &&
      isConsentActive(consent, now),
  );
}

export function hasImpliedInquiryConsent(consents: ConsentSnapshot[], now: Date = new Date()): boolean {
  return consents.some(
    (consent) =>
      consent.consentType === "IMPLIED" &&
      (consent.purpose === "INQUIRY" || consent.kind === "INQUIRY") &&
      isConsentActive(consent, now),
  );
}

export function canSendCommercial(consents: ConsentSnapshot[], now: Date = new Date()): boolean {
  return hasExpressMarketingConsent(consents, now);
}

export function canSendInquiryFollowUp(consents: ConsentSnapshot[], now: Date = new Date()): boolean {
  return hasExpressMarketingConsent(consents, now) || hasImpliedInquiryConsent(consents, now);
}

export function commercialSendDecision(input: {
  consents: ConsentSnapshot[];
  now?: Date;
  channel: "EMAIL" | "SMS" | "IN_APP";
  transactional?: boolean;
}): { allowed: boolean; reason?: string } {
  const now = input.now ?? new Date();
  if (input.transactional) {
    return { allowed: true };
  }
  if (!canSendCommercial(input.consents, now)) {
    return { allowed: false, reason: "No valid express consent for alerts or marketing." };
  }
  if (input.channel === "SMS" && isQuietHours(now)) {
    return { allowed: false, reason: "Quiet hours in America/Halifax (9:00 pm to 8:00 am)." };
  }
  return { allowed: true };
}

export function senderIdentification(): string {
  return [
    `${SENDER.name} · a program of ${SENDER.brokerage}`,
    SENDER.mailingAddress,
    `${SENDER.contactEmail} · ${SENDER.contactPhone}`,
  ].join("\n");
}

export function smsSenderIdentification(): string {
  return `${SENDER.name} · ${SENDER.brokerage} · ${SENDER.mailingAddress} · ${SENDER.contactEmail} · ${SENDER.contactPhone}`;
}

export function unsubscribeUrl(token: string, origin = ""): string {
  const path = `/unsubscribe/${token}`;
  return origin ? `${origin.replace(/\/$/, "")}${path}` : path;
}

export function commercialFooter(token: string, origin = ""): string {
  return [
    "",
    senderIdentification(),
    `Unsubscribe: ${unsubscribeUrl(token, origin)}`,
    "Unsubscribing takes effect immediately. Transactional showing confirmations may still be sent.",
  ].join("\n");
}

export function consentStatusLabel(consents: ConsentSnapshot[], now: Date = new Date()): {
  impliedInquiry: "active" | "expired" | "none";
  expressAlerts: "active" | "withdrawn" | "none";
  impliedExpiresAt: Date | null;
} {
  const implied = consents
    .filter((consent) => consent.consentType === "IMPLIED" && (consent.kind === "INQUIRY" || consent.purpose === "INQUIRY"))
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];
  const express = consents
    .filter((consent) => consent.consentType === "EXPRESS" && (consent.kind === "MARKETING" || consent.kind === "ALERTS" || consent.purpose === "ALERTS" || consent.purpose === "MARKETING"))
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];

  let impliedInquiry: "active" | "expired" | "none" = "none";
  if (implied) impliedInquiry = isConsentActive(implied, now) ? "active" : "expired";

  let expressAlerts: "active" | "withdrawn" | "none" = "none";
  if (express?.withdrawnAt) expressAlerts = "withdrawn";
  else if (express && isConsentActive(express, now)) expressAlerts = "active";
  else if (express) expressAlerts = "withdrawn";

  return {
    impliedInquiry,
    expressAlerts,
    impliedExpiresAt: implied?.expiresAt ?? null,
  };
}
