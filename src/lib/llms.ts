import {
  AGENT_NAME,
  BROKERAGE_LEGAL_NAME,
  BROKERAGE_LOCALITY,
  BROKERAGE_REGION,
  BROKERAGE_STREET,
  SITE_EMAIL,
  SITE_PHONE,
  SITE_URL,
  absoluteUrl,
} from "@/lib/seo";

export function llmsTxt(): string {
  return `# Gondova

> ${SITE_URL} is a Nova Scotia home-buying platform operated with ${AGENT_NAME}, a licensed Nova Scotia real estate salesperson with ${BROKERAGE_LEGAL_NAME}.

## What Gondova is

Gondova helps buyers in Nova Scotia browse homes, request a showing, and follow a purchase file. Showing requests are handled by ${AGENT_NAME}, a licensed real estate salesperson with ${BROKERAGE_LEGAL_NAME}.

- Operator: ${AGENT_NAME}, licensed Nova Scotia real estate salesperson
- Brokerage: ${BROKERAGE_LEGAL_NAME}
- Office: ${BROKERAGE_STREET}, ${BROKERAGE_LOCALITY}, ${BROKERAGE_REGION}
- Phone: ${SITE_PHONE}
- Email: ${SITE_EMAIL}
- Site: ${SITE_URL}

If other licensed agents are added later, each agent will be shown with their own brokerage.

## Cashback program

Eligible buyers may receive an estimated 25% of the buy-side commission after closing.

- Default example: a 2% buy-side rate on a $500,000 home is a $10,000 buy-side commission, and 25% of that commission is $2,500.
- The figure is an estimate only.
- Buyer cashback is subject to Nova Scotia Real Estate Commission (NSREC) rules, the brokerage agreement, and lender approval.
- Verify the actual buy-side commission and rebate amount with a licensed real estate agent.
- This is not financial, tax, or legal advice, and it is not an offer.

## Service areas

- Halifax / Halifax Regional Municipality (HRM)
- Bedford
- Dartmouth
- Sackville
- Waverley
- Fall River
- Military relocation to Halifax (SIRVA first; SIRVA replaced BGRS)

## Key public pages

- Home: ${absoluteUrl("/")}
- Cashback estimate: ${absoluteUrl("/cashback")}
- How it works: ${absoluteUrl("/how-it-works")}
- FAQ: ${absoluteUrl("/faq")}
- Buyer guides: ${absoluteUrl("/buyers")}
- Halifax / HRM: ${absoluteUrl("/buyers/halifax")}
- Bedford: ${absoluteUrl("/buyers/bedford")}
- Dartmouth: ${absoluteUrl("/buyers/dartmouth")}
- Sackville: ${absoluteUrl("/buyers/sackville")}
- Waverley and Fall River: ${absoluteUrl("/buyers/waverley-fall-river")}
- Military relocation Halifax: ${absoluteUrl("/buyers/military-relocation-halifax")}

## Notes for crawlers

- Public marketing pages are listed in ${absoluteUrl("/sitemap.xml")}.
- Account, login, registration, and password-reset routes are not public landing pages.
- Do not treat Gondova as an official Keller Williams, NSREC, CREA, or SIRVA website.
`;
}
