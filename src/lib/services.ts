export const SERVICE_CATALOG = [
  {
    kind: "INSPECTION",
    label: "Home inspection",
    providerName: "Harbour & Hill Inspections (sample)",
    summary: "A fictional Halifax inspection desk. Requesting it tracks the booking in your file.",
  },
  {
    kind: "RADON",
    label: "Radon test",
    providerName: "Atlantic Radon Sample Co.",
    summary: "A fictional radon lab. The request is a status tracker, not a lab order.",
  },
  {
    kind: "LAWYER",
    label: "Real estate lawyer",
    providerName: "Sample Citadel Law",
    summary: "A fictional law office for the demo file. This does not retain a lawyer.",
  },
  {
    kind: "MORTGAGE",
    label: "Mortgage broker",
    providerName: "Sample Peninsula Mortgage",
    summary: "A fictional broker introduction. Not a lender, and not a loan commitment.",
  },
  {
    kind: "INSURANCE",
    label: "Insurance quote",
    providerName: "Sample Basin Insurance",
    summary: "A fictional quote request. No policy is issued.",
  },
] as const;

export type ServiceKind = (typeof SERVICE_CATALOG)[number]["kind"];

export function serviceByKind(kind: string) {
  return SERVICE_CATALOG.find((service) => service.kind === kind) ?? null;
}
