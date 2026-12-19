export const ROLES = {
  BUYER: "BUYER",
  REALTOR: "REALTOR",
  ADMIN: "ADMIN",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const SHOWING_STATUS = {
  REQUESTED: "REQUESTED",
  MATCHED: "MATCHED",
  ACCEPTED: "ACCEPTED",
  CONFIRMED: "CONFIRMED",
  UNMATCHED: "UNMATCHED",
  CANCELLED: "CANCELLED",
  COMPLETED: "COMPLETED",
} as const;

export type ShowingStatus = (typeof SHOWING_STATUS)[keyof typeof SHOWING_STATUS];

export const ATTEMPT_OUTCOME = {
  OFFERED: "OFFERED",
  QUEUED: "QUEUED",
  ACCEPTED: "ACCEPTED",
  DECLINED: "DECLINED",
  SKIPPED: "SKIPPED",
} as const;

export const TASK_STATUS = {
  TODO: "TODO",
  IN_PROGRESS: "IN_PROGRESS",
  DONE: "DONE",
} as const;

export type TaskStatus = (typeof TASK_STATUS)[keyof typeof TASK_STATUS];

export const SERVICE_STATUS = {
  REQUESTED: "REQUESTED",
  SCHEDULED: "SCHEDULED",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
} as const;

export type ServiceStatus = (typeof SERVICE_STATUS)[keyof typeof SERVICE_STATUS];

export const OPEN_SHOWING_STATUSES = [SHOWING_STATUS.MATCHED, SHOWING_STATUS.ACCEPTED, SHOWING_STATUS.CONFIRMED] as const;

export const JOURNEY_MILESTONES = ["SHOWING", "OFFER", "INSPECTION", "CLOSING", "CASHBACK"] as const;
export type JourneyMilestone = (typeof JOURNEY_MILESTONES)[number];

export const MILESTONE_LABEL: Record<string, string> = {
  SHOWING: "Showing",
  OFFER: "Offer",
  INSPECTION: "Inspection",
  CLOSING: "Closing",
  CASHBACK: "Cashback payout",
};

export const CASHBACK_STATUS = {
  ESTIMATED: "ESTIMATED",
  PENDING_BROKER: "PENDING_BROKER",
  APPROVED: "APPROVED",
  PAID: "PAID",
} as const;

export const SHOWING_LABEL: Record<string, string> = {
  REQUESTED: "Finding a realtor",
  MATCHED: "Waiting on realtor",
  ACCEPTED: "Realtor accepted",
  CONFIRMED: "Time confirmed",
  UNMATCHED: "No realtor free",
  CANCELLED: "Cancelled",
  COMPLETED: "Visit complete",
};

export const ATTEMPT_LABEL: Record<string, string> = {
  OFFERED: "Offered",
  QUEUED: "Next in line",
  ACCEPTED: "Accepted",
  DECLINED: "Declined",
  SKIPPED: "Not needed",
};

export const TASK_LABEL: Record<string, string> = {
  TODO: "To do",
  IN_PROGRESS: "In progress",
  DONE: "Done",
};

export const SERVICE_LABEL: Record<string, string> = {
  REQUESTED: "Requested",
  SCHEDULED: "Scheduled",
  COMPLETED: "Complete",
  CANCELLED: "Cancelled",
};

export const ROLE_LABEL: Record<Role, string> = {
  BUYER: "Buyer",
  REALTOR: "Realtor",
  ADMIN: "Admin",
};

export function isRole(value: unknown): value is Role {
  return value === ROLES.BUYER || value === ROLES.REALTOR || value === ROLES.ADMIN;
}

export function homeForRole(role: Role): string {
  if (role === ROLES.REALTOR) return "/realtor";
  if (role === ROLES.ADMIN) return "/admin";
  return "/buyer";
}

export function safeNext(value: FormDataEntryValue | null): string | null {
  const next = String(value ?? "");
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null;
  if (next.includes("://")) return null;
  return next;
}

export function queryValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}
