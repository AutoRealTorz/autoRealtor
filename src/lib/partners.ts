export const SAMPLE_PARTNERS = [
  {
    kind: "INSPECTOR",
    name: "Alex Reid",
    firm: "Harbour & Hill Inspections (sample)",
    city: "Halifax",
    phone: "902-555-0141",
    email: "inspect@demo.gondova.ca",
    summary: "Sample Halifax home inspector. A referral records consent and a status. It does not hire anyone.",
  },
  {
    kind: "INSPECTOR",
    name: "Morgan Blake",
    firm: "Bedford Basin Home Checks (sample)",
    city: "Bedford",
    phone: "902-555-0142",
    email: "basinchecks@demo.gondova.ca",
    summary: "Sample inspector covering Bedford and Sackville.",
  },
  {
    kind: "MORTGAGE",
    name: "Riley Chen",
    firm: "Sample Peninsula Mortgage",
    city: "Halifax",
    phone: "902-555-0151",
    email: "mortgage@demo.gondova.ca",
    summary: "Sample mortgage broker introduction. Not a lender and not a loan commitment.",
  },
  {
    kind: "LAWYER",
    name: "Samir Patel",
    firm: "Sample Citadel Law",
    city: "Halifax",
    phone: "902-555-0161",
    email: "law@demo.gondova.ca",
    summary: "Sample Nova Scotia real estate lawyer. This demo does not retain counsel.",
  },
  {
    kind: "LAWYER",
    name: "Jamie MacLeod",
    firm: "Sample Narrows Legal",
    city: "Dartmouth",
    phone: "902-555-0162",
    email: "narrows@demo.gondova.ca",
    summary: "Sample Dartmouth conveyancing desk.",
  },
] as const;

export const PARTNER_KIND_LABEL: Record<string, string> = {
  INSPECTOR: "Home inspector",
  MORTGAGE: "Mortgage broker",
  LAWYER: "Real estate lawyer",
};
