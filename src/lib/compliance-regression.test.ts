import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { EXPRESS_ALERT_CONSENT_TEXT, SENDER, commercialFooter, smsSenderIdentification } from "./casl";
import {
  CALCULATOR_DISCLAIMER,
  CASHBACK_CARD_NOTE,
  CASHBACK_DISCLAIMER,
  CASHBACK_TERMS,
  CASHBACK_VERIFY_NOTE,
  IDX_DISCLAIMER,
  LAUNCH_AGENT_ROUTING,
  PORTFOLIO_NOTE,
  SAMPLE_LISTING_BANNER,
  TERRITORY_DISCLOSURE,
  WWREI_TEXT,
} from "./copy";
import { SAMPLE_LISTINGS } from "./listings/sample-feed";
import { NS_MUNICIPALITIES as DEED_TRANSFER_MUNICIPALITIES } from "./deed-transfer";
import { NS_MUNICIPALITY_COUNT, NS_MUNICIPALITIES } from "./ns-dtt";
import {
  renderAccountCreated,
  renderEmailVerification,
  renderFallbackQueued,
  renderOfferEscalated,
  renderPasswordReset,
  renderPhoneOtp,
  renderRealtorAccepted,
  renderSavedSearchAlert,
  renderShowingCancelled,
  renderShowingConfirmed,
  renderShowingRequested,
} from "./messaging/templates";
import { ALL_FAQS, CASHBACK_ELIGIBILITY_NOTE, HOW_IT_WORKS_STEPS, PRIVACY_SECTIONS, TERMS_SECTIONS } from "./trust-content";

const SRC_ROOT = resolve("src");
const TRADEMARK = /\bREALTORS?\b/i;
const URL_PATTERN = /https?:\/\/[^\s"'`]+/g;

function walk(dir: string): string[] {
  const entries = readdirSync(dir);
  const files: string[] = [];
  for (const entry of entries) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) files.push(...walk(path));
    else if (/\.(ts|tsx|json|webmanifest)$/.test(entry) && !entry.endsWith(".test.ts")) files.push(path);
  }
  return files;
}

function userFacingChunks(source: string): string[] {
  const withoutUrls = source.replace(URL_PATTERN, " ");
  const chunks: string[] = [];
  const stringPattern = /(["'`])((?:\\.|(?!\1)[\s\S])*?)\1/g;
  for (const match of withoutUrls.matchAll(stringPattern)) {
    chunks.push(match[2] ?? "");
  }
  const jsxPattern = />([^<>{}]+)</g;
  for (const match of withoutUrls.matchAll(jsxPattern)) {
    chunks.push(match[1] ?? "");
  }
  return chunks.map((chunk) => chunk.replace(/\$\{[^}]*\}/g, " "));
}

function trademarkHits(source: string): string[] {
  return userFacingChunks(source)
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk && chunk !== "REALTOR" && TRADEMARK.test(chunk));
}

const MESSAGE_VARS = {
  buyerFirstName: "Avery",
  listingAddress: "88 Fictional Harbourview, South End",
  preferredTimes: "2026-12-22 11:00",
  brokerage: "Keller Williams Select Realty",
  realtorName: "Milan Gonda",
  confirmedTime: "2026-12-22 11:00",
  unsubscribeToken: "abc123",
  origin: "https://gondova.ca",
  searchName: "South End",
  alertSummary: "A sample listing matches your saved search.",
  claimUrl: "https://gondova.ca/claim/demo",
  resetUrl: "https://gondova.ca/reset-password/demo",
  verifyUrl: "https://gondova.ca/verify-email/demo",
};

describe("CREA trademark regressions", () => {
  it("keeps user-facing src copy free of the REALTOR and REALTORS marks", () => {
    const hits: string[] = [];
    for (const file of walk(SRC_ROOT)) {
      const source = readFileSync(file, "utf8");
      for (const chunk of trademarkHits(source)) {
        hits.push(`${file}: ${chunk}`);
      }
    }
    expect(hits).toEqual([]);
  });

  it("uses licensed-agent wording in public disclosures", () => {
    expect(WWREI_TEXT).toMatch(/licensed agent/i);
    expect(SAMPLE_LISTING_BANNER).toMatch(/sample listing/i);
    expect(IDX_DISCLAIMER).toMatch(/future CREA Data Distribution Facility/i);
    expect(IDX_DISCLAIMER).not.toMatch(/live MLS/i);
  });
});

describe("NSREC cashback and calculator disclosures", () => {
  it("states NSREC, lender, and written-agreement conditions on every cashback notice", () => {
    for (const text of [CASHBACK_DISCLAIMER, CASHBACK_ELIGIBILITY_NOTE, CASHBACK_CARD_NOTE]) {
      expect(text).toMatch(/NSREC|Nova Scotia Real Estate Commission/i);
    }
    expect(CASHBACK_DISCLAIMER).toMatch(/lender approval/i);
    expect(CASHBACK_DISCLAIMER).toMatch(/written buyer representation agreement/i);
    expect(CASHBACK_DISCLAIMER).toMatch(/estimate/i);
    expect(CASHBACK_DISCLAIMER).toMatch(/licensed real estate agent/i);
    expect(CASHBACK_VERIFY_NOTE).toMatch(/estimate only/i);
    expect(CASHBACK_VERIFY_NOTE).toMatch(/licensed real estate agent/i);
    expect(CASHBACK_CARD_NOTE).toMatch(/licensed real estate agent/i);
    expect(CASHBACK_ELIGIBILITY_NOTE).toMatch(/lender approval/i);
    expect(CASHBACK_ELIGIBILITY_NOTE).toMatch(/written buyer representation agreement/i);
    expect(CASHBACK_ELIGIBILITY_NOTE).toMatch(/licensed real estate agent/i);
    expect(HOW_IT_WORKS_STEPS.at(-1)?.title).toMatch(/25% of the buy-side commission/i);
    expect(HOW_IT_WORKS_STEPS.at(-1)?.body).toMatch(/written buyer representation agreement/i);
    expect(HOW_IT_WORKS_STEPS.at(-1)?.body).toMatch(/licensed real estate agent/i);
    expect(ALL_FAQS.some((item) => /written buyer representation agreement/i.test(item.answer))).toBe(true);
    expect(ALL_FAQS.some((item) => /25% of the buy-side commission/i.test(`${item.question} ${item.answer}`))).toBe(true);
    expect(TERMS_SECTIONS.some((section) => /written buyer representation agreement/i.test(section.body))).toBe(true);
    expect(TERMS_SECTIONS.some((section) => /25% of the buy-side commission/i.test(section.body))).toBe(true);
    expect(CASHBACK_TERMS[0]).toMatch(/25% of the buy-side commission/);
    expect(CASHBACK_TERMS[0]).toMatch(/default 2% rate/);
    expect(CASHBACK_TERMS.join(" ")).toMatch(/broker or managing associate broker must approve the rebate in writing/i);
    const cashbackCopy = [
      CASHBACK_DISCLAIMER,
      CASHBACK_VERIFY_NOTE,
      CASHBACK_CARD_NOTE,
      CASHBACK_ELIGIBILITY_NOTE,
      ...CASHBACK_TERMS,
      ...HOW_IT_WORKS_STEPS.map((step) => `${step.title} ${step.body}`),
      ...ALL_FAQS.flatMap((item) => [item.question, item.answer]),
      ...TERMS_SECTIONS.map((section) => section.body),
    ].join("\n");
    expect(cashbackCopy).not.toMatch(/a quarter of the commission|one quarter of the commission/i);
    expect(cashbackCopy).not.toMatch(/half of the buy-side commission|50% buy-side|2\.5%/i);
  });

  it("marks calculator output as estimates only", () => {
    expect(CALCULATOR_DISCLAIMER).toMatch(/estimates only/i);
    expect(CALCULATOR_DISCLAIMER).toMatch(/not financial, tax, or legal advice/i);
    expect(readFileSync(resolve("src/components/payment-estimator.tsx"), "utf8")).toContain("CALCULATOR_DISCLAIMER");
    expect(readFileSync(resolve("src/components/mortgage-cashback-calculator.tsx"), "utf8")).toContain("CALCULATOR_DISCLAIMER");
    expect(readFileSync(resolve("src/components/deed-transfer-estimator.tsx"), "utf8")).toContain("CALCULATOR_DISCLAIMER");
    expect(readFileSync(resolve("src/components/cashback-calculator.tsx"), "utf8")).toContain("CashbackDisclaimer");
    expect(readFileSync(resolve("src/components/mortgage-cashback-calculator.tsx"), "utf8")).toContain("CashbackDisclaimer");
  });

  it("covers all 49 Nova Scotia municipalities in the deed transfer tax table", () => {
    expect(NS_MUNICIPALITY_COUNT).toBe(49);
    expect(new Set(NS_MUNICIPALITIES.map((item) => item.name)).size).toBe(49);
    expect(DEED_TRANSFER_MUNICIPALITIES).toHaveLength(49);
  });
});

describe("WWREI acknowledgment", () => {
  it("requires WWREI on showing requests and buyer registration", () => {
    const showingForm = readFileSync(resolve("src/components/showing-request-form.tsx"), "utf8");
    const showingAction = readFileSync(resolve("src/app/actions/showings.ts"), "utf8");
    const registerPage = readFileSync(resolve("src/app/register/page.tsx"), "utf8");
    const registerAction = readFileSync(resolve("src/app/actions/auth.ts"), "utf8");
    expect(showingForm).toMatch(/name="wwrei"[^>]*required|required[^>]*name="wwrei"/);
    expect(showingForm).not.toMatch(/name="wwrei"[^>]*(defaultChecked|checked=)/);
    expect(showingAction).toMatch(/formData\.get\("wwrei"\) !== "on"/);
    expect(showingAction).toMatch(/kind: "WWREI"/);
    expect(registerPage).toMatch(/name="wwrei"/);
    expect(registerAction).toMatch(/formData\.get\("wwrei"\) !== "on"/);
    expect(WWREI_TEXT).toMatch(/Working With the Real Estate Industry/);
  });

  it("shows timestamped WWREI history in the buyer portal and consent centre", () => {
    expect(readFileSync(resolve("src/app/buyer/consent/page.tsx"), "utf8")).toMatch(/Acknowledged/);
    expect(readFileSync(resolve("src/app/buyer/page.tsx"), "utf8")).toMatch(/Working With the Real Estate Industry acknowledged/);
  });
});

describe("CASL opt-in defaults and message identification", () => {
  it("never pre-checks marketing or express-consent boxes", () => {
    const files = [
      "src/components/showing-request-form.tsx",
      "src/app/buyer/consent/page.tsx",
      "src/app/register/page.tsx",
    ];
    for (const file of files) {
      const source = readFileSync(resolve(file), "utf8");
      expect(source).not.toMatch(/name="marketingConsent"[^>]*(defaultChecked|checked=)/);
      expect(source).not.toMatch(/name="expressConsent"[^>]*(defaultChecked|checked=)/);
    }
    expect(EXPRESS_ALERT_CONSENT_TEXT).toMatch(/optional/i);
    expect(readFileSync(resolve("src/components/showing-request-form.tsx"), "utf8")).toMatch(
      /name="marketingConsent"/,
    );
  });

  it("puts sender identification and a mailing address on every email and SMS template", () => {
    const rendered = [
      renderShowingRequested(MESSAGE_VARS),
      renderRealtorAccepted(MESSAGE_VARS),
      renderShowingConfirmed(MESSAGE_VARS),
      renderAccountCreated(MESSAGE_VARS),
      renderEmailVerification(MESSAGE_VARS),
      renderPhoneOtp("123456"),
      renderPasswordReset(MESSAGE_VARS),
      renderShowingCancelled(MESSAGE_VARS),
      renderSavedSearchAlert(MESSAGE_VARS),
      renderOfferEscalated(MESSAGE_VARS),
      renderFallbackQueued(MESSAGE_VARS),
    ];
    for (const message of rendered) {
      expect(message.emailBody).toContain("222 Waterfront Drive, Suite 106, Bedford, NS");
      expect(message.emailBody).toContain("902-980-0070");
      expect(message.emailBody).toContain("hello@gondova.ca");
      expect(message.smsBody).toContain("222 Waterfront Drive, Suite 106, Bedford, NS");
      expect(message.smsBody).toContain("902-980-0070");
      expect(message.smsBody).toContain(smsSenderIdentification());
    }
  });

  it("adds a working unsubscribe link to commercial messages", () => {
    const alert = renderSavedSearchAlert(MESSAGE_VARS);
    expect(alert.commercial).toBe(true);
    expect(alert.emailBody).toContain("Unsubscribe: https://gondova.ca/unsubscribe/abc123");
    expect(alert.smsBody).toContain("https://gondova.ca/unsubscribe/abc123");
    expect(commercialFooter("abc123", "https://gondova.ca")).toContain("/unsubscribe/abc123");
  });

  it("uses the Bedford brokerage office and Milan Gonda's cell in sender identification", () => {
    expect(SENDER.mailingAddress).toBe("222 Waterfront Drive, Suite 106, Bedford, NS");
    expect(SENDER.contactPhone).toBe("902-980-0070");
    expect(SENDER.mailingAddress).not.toMatch(/Barrington|sample mailing/i);
    expect(smsSenderIdentification()).toContain("902-980-0070");
  });
});

describe("NSREC advertising identity", () => {
  it("states launch routing, territory, and portfolio wording without implied independence", () => {
    expect(LAUNCH_AGENT_ROUTING).toMatch(/Milan Gonda/);
    expect(LAUNCH_AGENT_ROUTING).toMatch(/licensed real estate salesperson with Keller Williams Select Realty/);
    expect(LAUNCH_AGENT_ROUTING).toMatch(/each agent will be shown with their own brokerage/);
    expect(PORTFOLIO_NOTE).toBe(
      "Gondova is a portfolio demo by Milan Gonda, a licensed real estate salesperson with Keller Williams Select Realty, Halifax, Nova Scotia. Not an official Keller Williams product.",
    );
    expect(TERRITORY_DISCLOSURE).toBe(
      "Milan Gonda is authorized to trade in real estate in the province of Nova Scotia.",
    );
    expect(readFileSync(resolve("src/components/site-header.tsx"), "utf8")).toContain("HeaderBrandLockup");
    expect(readFileSync(resolve("src/components/brand-lockup.tsx"), "utf8")).toContain("LICENSEE_LINE");
    expect(readFileSync(resolve("src/components/brand-lockup.tsx"), "utf8")).toContain("BROKERED_BY_LABEL");
    expect(readFileSync(resolve("src/components/site-footer.tsx"), "utf8")).toContain("TERRITORY_DISCLOSURE");
    expect(readFileSync(resolve("src/components/site-footer.tsx"), "utf8")).toContain("KW_OWNERSHIP_STATEMENT");
    expect(readFileSync(resolve("src/app/page.tsx"), "utf8")).not.toMatch(/We find the agent|4\.9|highest rating/);
    expect(readFileSync(resolve("src/app/how-it-works/page.tsx"), "utf8")).toContain("LAUNCH_AGENT_ROUTING");
  });

  it("keeps fictional sample listings off the real brokerage name", () => {
    expect(SAMPLE_LISTINGS.every((listing) => listing.sellerBrokerage !== "Keller Williams Select Realty")).toBe(true);
    expect(SAMPLE_LISTINGS.some((listing) => listing.sellerBrokerage === "Sample Peninsula Realty")).toBe(true);
    expect(readFileSync(resolve("src/app/listings/[slug]/page.tsx"), "utf8")).not.toContain("Listed by");
  });
});

describe("PIPEDA privacy copy", () => {
  it("documents access, correction, deletion, processors, and retention", () => {
    const blob = PRIVACY_SECTIONS.map((section) => `${section.title} ${section.body}`).join("\n");
    expect(blob).toMatch(/access/i);
    expect(blob).toMatch(/correct/i);
    expect(blob).toMatch(/deletion/i);
    expect(blob).toMatch(/Resend/);
    expect(blob).toMatch(/Twilio/);
    expect(blob).toMatch(/Vercel|hosting/i);
    expect(blob).toMatch(/retention/i);
    expect(blob).toMatch(/withdraw/i);
    expect(blob).toMatch(/sample Nova Scotia listings/i);
  });
});
