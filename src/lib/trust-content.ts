export type FaqItem = {
  question: string;
  answer: string;
};

export const HOW_IT_WORKS_STEPS = [
  {
    step: "1",
    title: "Browse",
    body: "Search Nova Scotia homes on a map and list. Filter by community, price, beds, and property type. Until a live listing feed is approved, Gondova shows sample Nova Scotia listings so you can try the flow.",
  },
  {
    step: "2",
    title: "Book a showing",
    body: "Pick a home and a one-hour window. You can request a showing as a visitor. Gondova records the inquiry and sends a claim link so you can set a password.",
  },
  {
    step: "3",
    title: "Showing handled",
    body: "Showing requests on Gondova are handled by Milan Gonda, a licensed real estate salesperson with Keller Williams Select Realty. If other licensed agents are added later, each agent will be shown with their own brokerage.",
  },
  {
    step: "4",
    title: "Offer, inspection, and closing",
    body: "If you move forward, the same file tracks the offer, financing and inspection conditions, lawyer review, and closing. Advice notes are general education, not legal, tax, or lending advice.",
  },
  {
    step: "5",
    title: "25% of the buy-side commission",
    body: "Eligible buyers may receive an estimated 25% of the buy-side commission after closing. Buyer cashback is subject to Nova Scotia brokerage and NSREC rules, lender approval, and a written buyer representation agreement. Calculator figures are estimates only. Verify the actual buy-side commission and rebate amount with a licensed real estate agent. These figures are not financial, tax, or legal advice.",
  },
] as const;

export const HOW_IT_WORKS_ADVANTAGES = [
  {
    title: "Map-first browsing",
    body: "See homes in Halifax, Dartmouth, Bedford, and nearby communities on one map instead of hopping between listing sites and agent calendars.",
  },
  {
    title: "Showing dispatch, not phone tag",
    body: "Request a time once. Milan Gonda, a licensed real estate salesperson with Keller Williams Select Realty, handles the showing. If other licensed agents are added later, each agent will be shown with their own brokerage.",
  },
  {
    title: "One file from visit to keys",
    body: "The showing, checklist, service bookings, and purchase conditions stay on the same buyer file.",
  },
  {
    title: "Cashback explained up front",
    body: "The calculator shows the estimate of 25% of the buy-side commission, the default 2% rate, and the NSREC conditions before you book.",
  },
] as const;

export const BUYER_FAQS: FaqItem[] = [
  {
    question: "How does cashback of 25% of the buy-side commission work?",
    answer:
      "Gondova estimates 25% of the buy-side commission. The calculator uses price × buy-side rate × 25%. The rate starts at 2% and can be edited. The figure is an estimate only. Verify the actual buy-side commission and rebate amount with a licensed real estate agent. This is not financial, tax, or legal advice. Buyer cashback is subject to Nova Scotia brokerage and NSREC rules, lender approval, and a written buyer representation agreement. The actual amount depends on the cooperating commission, the Buyer Brokerage Agreement, and the written rebate schedule.",
  },
  {
    question: "Is the cashback guaranteed?",
    answer:
      "No. Buyer cashback is subject to Nova Scotia brokerage and NSREC rules, lender approval, and a written buyer representation agreement. A rebate is available only to a party to the transaction, and only after closing and receipt of commission by the brokerage. If the deal does not close, no rebate is paid. Terms must be in writing, and the broker or managing associate broker must approve the rebate, before any agreement is signed.",
  },
  {
    question: "Do I need to tell my lender about a rebate?",
    answer:
      "Yes. Tell your lender or mortgage broker about any expected cashback. Some lenders treat a rebate as part of the purchase funds or closing credits and may need to approve it. Gondova is not a lender and does not give mortgage advice.",
  },
  {
    question: "How does Gondova follow Nova Scotia Real Estate Commission rules?",
    answer:
      "Advertising on Gondova uses “licensed agent” or “real estate agent.” Rebates are described as estimates, with the conditions one click away. NSREC rules require incentives to be disclosed, approved by the brokerage, and paid by the brokerage when the rebate is over $500. This site is not legal advice. Confirm current NSREC requirements with the brokerage before you sign.",
  },
  {
    question: "How does showing dispatch work?",
    answer:
      "You pick a listing and a one-hour slot. Gondova ranks licensed agents who cover that neighbourhood and are free for the visit. The first agent is offered the showing. If they decline or the offer window expires, the next eligible agent is offered the visit. If nobody can take it, the request goes to the broker fallback queue.",
  },
  {
    question: "Who represents me at a showing?",
    answer:
      "An agent showing a home may represent the seller, the buyer, or neither. Gondova asks you to acknowledge the Working With the Real Estate Industry disclosure so agency is addressed before or at the first showing. Representation is confirmed in writing if you become a buyer client of the brokerage.",
  },
  {
    question: "Are the listings on Gondova live board or CREA DDF data?",
    answer:
      "Not while the demo listing banner is showing. Sample Nova Scotia listings are displayed while a future CREA DDF listing feed is prepared. Those records are invented for product demonstration. They are not for sale, and they are not pulled from ViewPoint, Property Online, a live listing-board feed, or a current CREA DDF sync.",
  },
  {
    question: "How do saved-search alerts and email or SMS consent work?",
    answer:
      "Under Canada's anti-spam law (CASL), ongoing saved-search alerts and marketing by email or SMS need express consent. A showing inquiry can create implied consent for related follow-up for six months. Commercial messages identify Gondova, include a mailing address, and carry a one-click unsubscribe. Commercial SMS is held during quiet hours in America/Halifax, from 9:00 pm to 8:00 am.",
  },
  {
    question: "How do I unsubscribe or delete my account?",
    answer:
      "Use the unsubscribe link in any commercial email or SMS, or open the Consent centre after you sign in. Unsubscribing stops alerts and marketing. Transactional showing confirmations may still be sent. To ask for access, correction, or deletion of personal information, email hello@gondova.ca.",
  },
  {
    question: "What personal information does Gondova collect?",
    answer:
      "Gondova collects what it needs to run a showing and a buyer file: name, email, mobile number, preferred times, saved homes and searches, consent records, and messages about the visit. See the privacy policy for PIPEDA rights, retention, and contact details.",
  },
];

export const AGENT_FAQS: FaqItem[] = [
  {
    question: "Who can accept a showing on Gondova?",
    answer:
      "Only a licensed Nova Scotia agent with an active profile, a matching service area, and an open hour. Matching ignores case and extra spaces in neighbourhood names. The brokerage remains responsible for supervision, advertising, and any rebate paid to a buyer.",
  },
  {
    question: "Can an agent pay the cashback directly?",
    answer:
      "No. Under NSREC rules, a remuneration rebate over $500 must be paid by the brokerage, not the salesperson. The written rebate schedule belongs on the buyer file before an agreement is signed.",
  },
  {
    question: "Does Gondova replace the brokerage agreement?",
    answer:
      "No. Gondova is a buyer platform for browsing, showing dispatch, and file tracking. Buyer representation, commission, and any rebate still sit in the brokerage's written agreements and NSREC forms.",
  },
];

export const ALL_FAQS: FaqItem[] = [...BUYER_FAQS, ...AGENT_FAQS];

export const PRIVACY_SECTIONS = [
  {
    title: "Who we are",
    body: "Gondova (gondova.ca) is a Nova Scotia buyer platform for property browsing, licensed-agent showing dispatch, and buyer-file tracking. Contact: hello@gondova.ca. This policy describes how Gondova handles personal information under Canada's Personal Information Protection and Electronic Documents Act (PIPEDA) and Canada's anti-spam legislation (CASL).",
  },
  {
    title: "What we collect",
    body: "We collect information you give us and information created when you use the service: name, email, mobile number, password hash, showing times and listing addresses, saved homes and searches, Working With the Real Estate Industry acknowledgments, consent and unsubscribe records, messages about a visit or purchase file, phone-verification codes when SMS checks are enabled, and technical logs needed to keep the service secure. We do not ask for government ID images on this site. FINTRAC tracking, when used on a purchase file, stores verification status and a vendor reference only.",
  },
  {
    title: "Why we use it",
    body: "We use personal information to create and secure your account, match a showing to a licensed agent, send transactional confirmations, run saved-search alerts if you opt in, keep an audit trail for the brokerage, and meet legal and regulatory duties. We do not sell personal information.",
  },
  {
    title: "Showing requests",
    body: "A visitor can request a showing with a name, email, and mobile number. That inquiry creates a buyer record and a claim link. We use those details to offer the visit to a licensed agent, confirm the time, and keep the showing file. A showing inquiry may give implied CASL consent for related commercial messages for six months. Ongoing alerts still need express consent.",
  },
  {
    title: "Email and SMS alerts",
    body: "Saved-search alerts and marketing email or SMS are sent only with express consent, unless a message is transactional, such as a showing confirmation, claim link, or password reset. Commercial messages identify Gondova, include contact details, and provide a working unsubscribe. You can withdraw consent at any time. Unsubscribing takes effect promptly. Commercial SMS is not sent during quiet hours in America/Halifax (9:00 pm to 8:00 am).",
  },
  {
    title: "Sharing",
    body: "We share showing and file details with the licensed agent assigned to the visit and the supervising brokerage. Service providers that process data for Gondova include the hosting platform (Vercel or an equivalent host), the database host, Resend when live email is configured, and Twilio when live SMS is configured. In demo mode, email and SMS stay in the on-site message log. We share your details with a mortgage, inspection, legal, or insurance partner only if you ask for that referral and consent to the share. We may disclose information if required by law.",
  },
  {
    title: "Retention and security",
    body: "We keep account, showing, WWREI acknowledgment, consent, message, and purchase-file records for as long as needed to provide the service, resolve disputes, and meet brokerage and legal retention duties. Claim, verification, and password-reset tokens expire on the schedule shown in those messages. Session cookies are httpOnly. Access to buyer, agent, and admin records is role-checked on the server. Demo seed data can be reset by the operator; personal information you submit is still handled under this policy until it is deleted or the retention duty ends.",
  },
  {
    title: "Your rights",
    body: "Under PIPEDA you may ask to access your personal information, correct inaccurate records, withdraw CASL consent, or request deletion of your account, subject to records the brokerage must keep for a transaction or legal duty. Use the Consent centre to review consent history and WWREI acknowledgments, or email hello@gondova.ca. We will respond within a reasonable time. You may also contact the Office of the Privacy Commissioner of Canada if you have a privacy concern.",
  },
  {
    title: "Demo and sample data",
    body: "While a future CREA DDF listing feed is prepared, Gondova displays sample Nova Scotia listings. Those listing records are invented and are not live inventory. Account, showing, and consent data you submit are still treated as personal information under this policy.",
  },
  {
    title: "Changes",
    body: "We will update this page when our practices change. The date at the top of the policy is the latest revision. Continued use after an update means you have read the revised policy.",
  },
] as const;

export const TERMS_SECTIONS = [
  {
    title: "The service",
    body: "Gondova (gondova.ca, hello@gondova.ca) helps Nova Scotia buyers browse homes, request showings, and follow a purchase file. Showing visits are fulfilled by licensed real estate agents. Gondova is not a substitute for a Buyer Brokerage Agreement, a lawyer, a lender, or an inspector.",
  },
  {
    title: "Licensed agents",
    body: "Showings are offered to licensed agents. Gondova uses “licensed agent” or “real estate agent” in public copy. An agent who shows a home may represent the seller, the buyer, or neither. Agency is addressed with the Working With the Real Estate Industry disclosure before or at the first showing.",
  },
  {
    title: "Listings and demo data",
    body: "Listing details can change and may contain errors. Confirm price, status, and inclusions with a licensed agent before you rely on them. When the demo listing banner is shown, the homes on Gondova are sample Nova Scotia listings displayed while a future CREA DDF listing feed is prepared. Sample listings are not for sale and are not live board inventory.",
  },
  {
    title: "Cashback eligibility",
    body: "The advertised cashback is an estimate of 25% of the buy-side commission. Buyer cashback is subject to Nova Scotia brokerage and NSREC rules, lender approval, and a written buyer representation agreement. A rebate must be disclosed in writing and approved by the brokerage before an agreement is signed. Any rebate over $500 is paid by the brokerage, not the individual licensed agent. The rebate is paid only to a party to the transaction, after closing and receipt of commission. If the purchase does not close, no rebate is paid. Tell your lender about any expected cashback. Calculator figures are estimates only. Verify the actual buy-side commission and rebate amount with a licensed real estate agent. These figures are not financial, tax, or legal advice.",
  },
  {
    title: "Accounts and acceptable use",
    body: "You must provide accurate contact details for a showing request. Do not misuse the service, attempt to access another person's file, or submit unlawful content. We may suspend an account that threatens the service or other users.",
  },
  {
    title: "Communications",
    body: "Transactional messages about a showing, claim link, or security event may be sent without marketing consent. Saved-search alerts and marketing email or SMS require CASL consent and include an unsubscribe. See the privacy policy for details.",
  },
  {
    title: "No professional advice",
    body: "Calculators, checklists, and advice notes on Gondova are general education. They are not legal, tax, lending, insurance, or brokerage advice. Rely on your licensed agent, lawyer, lender, and inspector for your purchase.",
  },
  {
    title: "Limitation",
    body: "Gondova is provided as available. To the extent Nova Scotia law allows, Gondova is not liable for listing inaccuracies, a missed showing, a lender decision, or a purchase that does not close. Nothing in these terms limits rights that cannot be waived under applicable law.",
  },
  {
    title: "Governing law",
    body: "These terms are governed by the laws of Nova Scotia and the federal laws of Canada that apply there. Questions: hello@gondova.ca.",
  },
] as const;

export const CASHBACK_ELIGIBILITY_NOTE =
  "Buyer cashback is subject to Nova Scotia brokerage and NSREC rules, lender approval, and a written buyer representation agreement. Estimates are not an offer, and they are not financial, tax, or legal advice. Verify the actual buy-side commission and rebate amount with a licensed real estate agent.";
