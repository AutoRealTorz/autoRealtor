export const SERVICE_CATALOG = [
  {
    kind: "INSPECTION",
    label: "Home inspection",
    providerName: "Home inspection request",
    summary: "Ask Gondova to track a home inspection request on this file. This does not hire an inspector or name a firm.",
  },
  {
    kind: "RADON",
    label: "Radon test",
    providerName: "Radon test request",
    summary: "Ask Gondova to track a radon test request. This is a status on the file, not a lab order.",
  },
  {
    kind: "LAWYER",
    label: "Real estate lawyer",
    providerName: "Real estate lawyer request",
    summary: "Ask Gondova to track a lawyer referral request. This does not retain counsel or name a firm.",
  },
  {
    kind: "MORTGAGE",
    label: "Mortgage broker",
    providerName: "Mortgage broker request",
    summary: "Ask Gondova to track a mortgage introduction request. This is not a lender and not a loan commitment.",
  },
  {
    kind: "INSURANCE",
    label: "Insurance quote",
    providerName: "Insurance quote request",
    summary: "Ask Gondova to track an insurance quote request. No policy is issued here.",
  },
] as const;

export type ServiceKind = (typeof SERVICE_CATALOG)[number]["kind"];

export function serviceByKind(kind: string) {
  return SERVICE_CATALOG.find((service) => service.kind === kind) ?? null;
}
