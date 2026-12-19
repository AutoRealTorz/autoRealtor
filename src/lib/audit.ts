import { prisma } from "@/lib/db";

export const AUDIT_EVENT = {
  SHOWING_REQUESTED: "SHOWING_REQUESTED",
  CASL_CONSENT: "CASL_CONSENT",
  CASL_UNSUBSCRIBE: "CASL_UNSUBSCRIBE",
  DISPATCH_OFFER: "DISPATCH_OFFER",
  DISPATCH_CLAIM: "DISPATCH_CLAIM",
  DISPATCH_TIMEOUT: "DISPATCH_TIMEOUT",
  DISPATCH_ESCALATION: "DISPATCH_ESCALATION",
  DISPATCH_FALLBACK: "DISPATCH_FALLBACK",
  SHOWINGTIME_BOOKED: "SHOWINGTIME_BOOKED",
  WWREI_ACCEPTED: "WWREI_ACCEPTED",
  BBA_ACCEPTED: "BBA_ACCEPTED",
  REBATE_SCHEDULE_ACCEPTED: "REBATE_SCHEDULE_ACCEPTED",
  PARTNER_REFERRAL_CONSENT: "PARTNER_REFERRAL_CONSENT",
  BROKER_REBATE_APPROVAL: "BROKER_REBATE_APPROVAL",
  FINTRAC_STATUS: "FINTRAC_STATUS",
  DOCUMENT_UPLOAD: "DOCUMENT_UPLOAD",
  DOCUMENT_VIEW: "DOCUMENT_VIEW",
  SAVED_SEARCH: "SAVED_SEARCH",
  ALERT_RUN: "ALERT_RUN",
} as const;

export type AuditEventType = (typeof AUDIT_EVENT)[keyof typeof AUDIT_EVENT];

export type AuditInput = {
  actorId?: string | null;
  actorRole?: string | null;
  eventType: AuditEventType | string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  payload?: Record<string, unknown>;
};

/** Append-only. Application code must never update or delete audit rows. */
export async function appendAudit(input: AuditInput) {
  return prisma.auditLog.create({
    data: {
      actorId: input.actorId ?? null,
      actorRole: input.actorRole ?? null,
      eventType: input.eventType,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      summary: input.summary,
      payloadJson: JSON.stringify(input.payload ?? {}),
    },
  });
}

export function parseAuditPayload(payloadJson: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(payloadJson) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return {};
  } catch {
    return {};
  }
}
