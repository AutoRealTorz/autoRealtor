export const SAMPLE_PARTNERS = [
  {
    kind: "INSPECTOR",
    name: "Home inspector request",
    firm: "Home inspector referral",
    city: "Nova Scotia",
    phone: "902-980-0070",
    email: "hello@gondova.ca",
    summary:
      "Request an introduction to a Nova Scotia home inspector. Gondova records consent and a status. It does not hire an inspector or name a preferred firm.",
  },
  {
    kind: "MORTGAGE",
    name: "Mortgage broker request",
    firm: "Mortgage broker referral",
    city: "Nova Scotia",
    phone: "902-980-0070",
    email: "hello@gondova.ca",
    summary:
      "Request an introduction to a mortgage broker or lender. This is not a loan commitment and Gondova does not name a preferred lender.",
  },
  {
    kind: "LAWYER",
    name: "Real estate lawyer request",
    firm: "Real estate lawyer referral",
    city: "Nova Scotia",
    phone: "902-980-0070",
    email: "hello@gondova.ca",
    summary:
      "Request an introduction to a Nova Scotia real estate lawyer. Gondova does not retain counsel or name a preferred firm.",
  },
] as const;

export const PARTNER_KIND_LABEL: Record<string, string> = {
  INSPECTOR: "Home inspector",
  MORTGAGE: "Mortgage broker",
  LAWYER: "Real estate lawyer",
};

const FICTIONAL_PARTNER_PATTERN = /sample|harbour & hill|bedford basin home checks|citadel law|narrows legal|peninsula mortgage/i;

export function publicPartnerFirm(partner: { kind: string; firm: string }): string {
  if (FICTIONAL_PARTNER_PATTERN.test(partner.firm)) {
    return `${PARTNER_KIND_LABEL[partner.kind] ?? "Referral"} referral`;
  }
  return partner.firm;
}
