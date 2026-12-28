import type { FaqItem } from "@/lib/trust-content";

export type BuyerLanding = {
  slug: string;
  path: string;
  navLabel: string;
  title: string;
  description: string;
  eyebrow: string;
  heading: string;
  lede: string;
  areaServed: string;
  sections: { title: string; body: string }[];
  faqs: FaqItem[];
};

const CASHBACK_LINE =
  "Eligible buyers may receive an estimated 25% of the buy-side commission after closing. The calculator starts at a 2% buy-side rate. Figures are estimates only. Verify the actual buy-side commission and rebate amount with a licensed real estate agent.";

const COMPLIANCE_LINE =
  "Buyer cashback is subject to Nova Scotia brokerage and NSREC rules, lender approval, and a written buyer representation agreement. Rebates must be disclosed and approved by the brokerage. This is not financial, tax, or legal advice.";

export const BUYER_LANDINGS: BuyerLanding[] = [
  {
    slug: "halifax",
    path: "/buyers/halifax",
    navLabel: "Halifax / HRM buyers",
    title: "Halifax and HRM buyer showings and cashback estimate",
    description:
      "Book a Halifax or HRM home showing with Milan Gonda of Keller Williams Select Realty. Cashback is an estimate of 25% of the buy-side commission. Verify the amount with a licensed real estate agent.",
    eyebrow: "Halifax Regional Municipality",
    heading: "Buying in Halifax and HRM.",
    lede: "Gondova helps Nova Scotia buyers browse homes, request a showing, and follow a purchase file. Showing requests are handled by Milan Gonda, a licensed real estate salesperson with Keller Williams Select Realty.",
    areaServed: "Halifax Regional Municipality, Nova Scotia",
    sections: [
      {
        title: "Showings in Halifax",
        body: "Pick a home and a one-hour window. Gondova records the request and routes the visit to Milan Gonda at Keller Williams Select Realty. If other licensed agents are added later, each agent will be shown with their own brokerage.",
      },
      {
        title: "Cashback estimate",
        body: `${CASHBACK_LINE} ${COMPLIANCE_LINE}`,
      },
      {
        title: "What this page does not claim",
        body: "This page does not publish average sale prices, inventory counts, or neighbourhood rankings. Confirm current listing details, commission, and rebate terms with a licensed agent before you rely on any figure.",
      },
    ],
    faqs: [
      {
        question: "Who handles Halifax showing requests on Gondova?",
        answer:
          "Showing requests on Gondova are handled by Milan Gonda, a licensed real estate salesperson with Keller Williams Select Realty. If other licensed agents are added later, each agent will be shown with their own brokerage.",
      },
      {
        question: "How is Halifax buyer cashback estimated?",
        answer: CASHBACK_LINE,
      },
      {
        question: "Is the cashback guaranteed?",
        answer:
          "No. Buyer cashback is subject to Nova Scotia brokerage and NSREC rules, lender approval, and a written buyer representation agreement. If the deal does not close, no rebate is paid.",
      },
    ],
  },
  {
    slug: "bedford",
    path: "/buyers/bedford",
    navLabel: "Bedford buyers",
    title: "Bedford buyer showings and cashback estimate",
    description:
      "Request a Bedford home showing with Milan Gonda of Keller Williams Select Realty. Cashback is an estimate of 25% of the buy-side commission, starting from a 2% example rate.",
    eyebrow: "Bedford",
    heading: "Buying in Bedford.",
    lede: "Bedford buyers can browse homes, request a showing, and keep the visit, checklist, and cashback estimate on one file. Keller Williams Select Realty is the brokerage for this service.",
    areaServed: "Bedford, Nova Scotia",
    sections: [
      {
        title: "Bedford showings",
        body: "Request a time that works for you. Showing requests are handled by Milan Gonda, a licensed real estate salesperson with Keller Williams Select Realty, whose office mailing address is in Bedford.",
      },
      {
        title: "Cashback estimate",
        body: `${CASHBACK_LINE} ${COMPLIANCE_LINE}`,
      },
      {
        title: "Local next steps",
        body: "If you move forward, the same file can track inspection, financing, lawyer review, and closing. Gondova does not name a preferred inspector, lender, or law firm.",
      },
    ],
    faqs: [
      {
        question: "Can I request a Bedford showing through Gondova?",
        answer:
          "Yes. Choose a listing or paste an address, pick a one-hour window, and submit the request. Showing requests are handled by Milan Gonda of Keller Williams Select Realty.",
      },
      {
        question: "How is Bedford buyer cashback estimated?",
        answer: CASHBACK_LINE,
      },
      {
        question: "Do I need a written agreement before a rebate is paid?",
        answer:
          "Yes. Rebate details must be in writing, and the broker or managing associate broker must approve the rebate in writing, before any agreement is signed.",
      },
    ],
  },
  {
    slug: "dartmouth",
    path: "/buyers/dartmouth",
    navLabel: "Dartmouth buyers",
    title: "Dartmouth buyer showings and cashback estimate",
    description:
      "Book a Dartmouth home showing with Milan Gonda of Keller Williams Select Realty. Buyer cashback is an estimate of 25% of the buy-side commission, not a guaranteed payment.",
    eyebrow: "Dartmouth",
    heading: "Buying in Dartmouth.",
    lede: "Dartmouth buyers can search homes, request a showing, and review an estimated cashback of 25% of the buy-side commission before they book.",
    areaServed: "Dartmouth, Nova Scotia",
    sections: [
      {
        title: "Dartmouth showings",
        body: "Gondova records the showing request and routes it to Milan Gonda, a licensed real estate salesperson with Keller Williams Select Realty. Agency is addressed with the Working With the Real Estate Industry disclosure.",
      },
      {
        title: "Cashback estimate",
        body: `${CASHBACK_LINE} ${COMPLIANCE_LINE}`,
      },
      {
        title: "Keep the file together",
        body: "After a confirmed showing, the buyer file can track offer conditions, document uploads, and consented referral requests. Advice notes are general education, not legal or lending advice.",
      },
    ],
    faqs: [
      {
        question: "Who shows homes in Dartmouth for Gondova buyers?",
        answer:
          "Showing requests are handled by Milan Gonda, a licensed real estate salesperson with Keller Williams Select Realty.",
      },
      {
        question: "How is Dartmouth buyer cashback estimated?",
        answer: CASHBACK_LINE,
      },
      {
        question: "Should I tell my lender about a rebate?",
        answer:
          "Yes. Tell your lender or mortgage broker about any expected cashback. Some lenders treat a rebate as part of the purchase funds or closing credits and may need to approve it.",
      },
    ],
  },
  {
    slug: "sackville",
    path: "/buyers/sackville",
    navLabel: "Sackville buyers",
    title: "Sackville buyer showings and cashback estimate",
    description:
      "Request a Sackville or Lower Sackville showing with Milan Gonda of Keller Williams Select Realty. Cashback is an estimate of 25% of the buy-side commission.",
    eyebrow: "Sackville",
    heading: "Buying in Sackville.",
    lede: "Sackville and Lower Sackville buyers can request a showing and review rebate conditions before they start a purchase file.",
    areaServed: "Sackville, Nova Scotia",
    sections: [
      {
        title: "Sackville showings",
        body: "Submit a one-hour window for a Sackville-area home. Showing requests are handled by Milan Gonda, a licensed real estate salesperson with Keller Williams Select Realty.",
      },
      {
        title: "Cashback estimate",
        body: `${CASHBACK_LINE} ${COMPLIANCE_LINE}`,
      },
      {
        title: "No invented market figures",
        body: "This guide does not quote typical Sackville prices or days on market. Ask a licensed agent for current listing facts before you make an offer.",
      },
    ],
    faqs: [
      {
        question: "Does Gondova cover Lower Sackville as well as Sackville?",
        answer:
          "Yes. Buyers can search Sackville and Lower Sackville and request a showing. Showing requests are handled by Milan Gonda of Keller Williams Select Realty.",
      },
      {
        question: "How is Sackville buyer cashback estimated?",
        answer: CASHBACK_LINE,
      },
      {
        question: "Who pays a rebate over $500?",
        answer:
          "Under NSREC rules, a remuneration rebate over $500 must be paid by the brokerage, not the individual licensed agent.",
      },
    ],
  },
  {
    slug: "waverley-fall-river",
    path: "/buyers/waverley-fall-river",
    navLabel: "Waverley & Fall River",
    title: "Waverley and Fall River buyer showings and cashback estimate",
    description:
      "Book a Waverley or Fall River showing with Milan Gonda of Keller Williams Select Realty. Buyer cashback is an estimate of 25% of the buy-side commission.",
    eyebrow: "Waverley and Fall River",
    heading: "Buying in Waverley and Fall River.",
    lede: "Buyers looking in Waverley and Fall River can request a showing and read the cashback conditions in plain language before they book.",
    areaServed: "Waverley and Fall River, Nova Scotia",
    sections: [
      {
        title: "Showings east of Bedford",
        body: "Request a visit for a Waverley or Fall River home. Showing requests are handled by Milan Gonda, a licensed real estate salesperson with Keller Williams Select Realty.",
      },
      {
        title: "Cashback estimate",
        body: `${CASHBACK_LINE} ${COMPLIANCE_LINE}`,
      },
      {
        title: "Confirm the details",
        body: "Listing facts, well and septic notes, and commute times should be confirmed for the specific property. This page does not publish community statistics.",
      },
    ],
    faqs: [
      {
        question: "Can I request a showing in Waverley or Fall River?",
        answer:
          "Yes. Search or paste the address, choose a one-hour window, and submit the request. Showing requests are handled by Milan Gonda of Keller Williams Select Realty.",
      },
      {
        question: "How is cashback estimated for these communities?",
        answer: CASHBACK_LINE,
      },
      {
        question: "Is Gondova a substitute for a lawyer or lender?",
        answer:
          "No. Gondova is not a substitute for a Buyer Brokerage Agreement, a lawyer, a lender, or an inspector.",
      },
    ],
  },
  {
    slug: "military-relocation-halifax",
    path: "/buyers/military-relocation-halifax",
    navLabel: "Military relocation Halifax",
    title: "Military relocation Halifax buyer showings and cashback estimate",
    description:
      "Halifax military relocation showings with Milan Gonda of Keller Williams Select Realty. Milan is registered with SIRVA, which replaced BGRS. Cashback is an estimate of 25% of the buy-side commission.",
    eyebrow: "Military relocation · Halifax",
    heading: "Military relocation to Halifax.",
    lede: "Canadian Armed Forces families posting to Halifax can request showings and review cashback conditions with Milan Gonda of Keller Williams Select Realty. Milan is registered with SIRVA, which replaced BGRS. Some families still search for BGRS.",
    areaServed: "Halifax Regional Municipality, Nova Scotia",
    sections: [
      {
        title: "SIRVA, and the older BGRS name",
        body: "Milan Gonda is registered with SIRVA, the relocation program that replaced BGRS. If your posting package still uses the BGRS name, you can still start with a Gondova showing request and confirm current relocation steps with your relocation provider.",
      },
      {
        title: "Halifax showings during a posting",
        body: "Share the homes and times that work around house-hunting leave. Showing requests are handled by Milan Gonda, a licensed real estate salesperson with Keller Williams Select Realty. This page does not promise a posting timeline or a specific entitlement.",
      },
      {
        title: "Cashback estimate",
        body: `${CASHBACK_LINE} ${COMPLIANCE_LINE} Confirm any rebate with your licensed agent and, if required, with your relocation and lending advisors.`,
      },
    ],
    faqs: [
      {
        question: "Is Milan Gonda registered with SIRVA?",
        answer:
          "Yes. Milan Gonda is registered with SIRVA, which replaced BGRS. Families who still search for BGRS can use this page as a starting point and confirm current program steps with SIRVA.",
      },
      {
        question: "Can a relocating CAF family request Halifax showings on Gondova?",
        answer:
          "Yes. Request a showing for a Halifax-area home and a one-hour window. Showing requests are handled by Milan Gonda, a licensed real estate salesperson with Keller Williams Select Realty.",
      },
      {
        question: "How is cashback estimated for a military relocation purchase?",
        answer: `${CASHBACK_LINE} Relocation entitlements are separate from this brokerage rebate estimate.`,
      },
    ],
  },
];

export const BUYER_LANDING_NAV = BUYER_LANDINGS.map((landing) => ({
  href: landing.path,
  label: landing.navLabel,
}));

export function buyerLandingBySlug(slug: string): BuyerLanding | undefined {
  return BUYER_LANDINGS.find((landing) => landing.slug === slug);
}
