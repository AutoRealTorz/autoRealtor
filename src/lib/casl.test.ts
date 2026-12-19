import { describe, expect, it } from "vitest";
import {
  addMonths,
  canSendCommercial,
  commercialSendDecision,
  consentStatusLabel,
  impliedInquiryExpiry,
  isQuietHours,
  type ConsentSnapshot,
} from "./casl";
import { zonedDateTimeToUtc } from "./time";

const express: ConsentSnapshot = {
  kind: "ALERTS",
  consentType: "EXPRESS",
  purpose: "ALERTS",
  expiresAt: null,
  withdrawnAt: null,
  createdAt: new Date("2026-12-01T12:00:00.000Z"),
};

const implied: ConsentSnapshot = {
  kind: "INQUIRY",
  consentType: "IMPLIED",
  purpose: "INQUIRY",
  expiresAt: impliedInquiryExpiry(new Date("2026-12-01T12:00:00.000Z")),
  withdrawnAt: null,
  createdAt: new Date("2026-12-01T12:00:00.000Z"),
};

describe("CASL consent and quiet hours", () => {
  it("keeps implied inquiry consent for six months", () => {
    const start = new Date("2026-12-01T12:00:00.000Z");
    const expiry = impliedInquiryExpiry(start);
    expect(expiry.getUTCMonth()).toBe(5);
    expect(expiry.getUTCFullYear()).toBe(2027);
  });

  it("clamps end-of-month dates when adding six months", () => {
    const expiry = addMonths(new Date("2026-08-31T15:00:00.000Z"), 6);
    expect(expiry.toISOString()).toBe("2027-02-28T15:00:00.000Z");
  });

  it("requires express consent for commercial alerts", () => {
    expect(canSendCommercial([implied])).toBe(false);
    expect(canSendCommercial([express])).toBe(true);
    expect(canSendCommercial([{ ...express, withdrawnAt: new Date() }])).toBe(false);
  });

  it("treats 9 pm to 8 am America/Halifax as quiet hours", () => {
    expect(isQuietHours(zonedDateTimeToUtc("2026-12-19", "21:00"))).toBe(true);
    expect(isQuietHours(zonedDateTimeToUtc("2026-12-19", "07:59"))).toBe(true);
    expect(isQuietHours(zonedDateTimeToUtc("2026-12-19", "08:00"))).toBe(false);
    expect(isQuietHours(zonedDateTimeToUtc("2026-12-19", "20:59"))).toBe(false);
  });

  it("holds commercial SMS during quiet hours and allows transactional sends", () => {
    const night = zonedDateTimeToUtc("2026-12-19", "22:15");
    expect(commercialSendDecision({ consents: [express], now: night, channel: "SMS" }).allowed).toBe(false);
    expect(commercialSendDecision({ consents: [express], now: night, channel: "EMAIL" }).allowed).toBe(true);
    expect(commercialSendDecision({ consents: [], now: night, channel: "SMS", transactional: true }).allowed).toBe(true);
  });

  it("summarizes portal consent status after unsubscribe", () => {
    const status = consentStatusLabel([implied, { ...express, withdrawnAt: new Date("2026-12-10T12:00:00.000Z") }]);
    expect(status.impliedInquiry).toBe("active");
    expect(status.expressAlerts).toBe("withdrawn");
  });
});
