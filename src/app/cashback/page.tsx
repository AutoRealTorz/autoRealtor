import type { Metadata } from "next";
import Link from "next/link";
import { CashbackCalculator } from "@/components/cashback-calculator";
import { Container, PageIntro, Panel, btnGhost } from "@/components/ui";
import { BROKERAGE_ATTRIBUTION, CASHBACK_TERMS } from "@/lib/copy";
import { pageMetadata } from "@/lib/seo";
import { CASHBACK_ELIGIBILITY_NOTE } from "@/lib/trust-content";

export const metadata: Metadata = pageMetadata({
  title: "Cashback estimate",
  description:
    "Estimate cashback of 25% of the buy-side commission. Figures are estimates only. Verify the actual buy-side commission and rebate amount with a licensed real estate agent. Subject to NSREC rules, lender approval, and a written buyer representation agreement.",
  path: "/cashback",
});
export const revalidate = 300;

export default function CashbackPage() {
  return (
    <Container className="py-8 lg:py-12">
      <PageIntro
        eyebrow="Estimate only"
        title="25% of the buy-side commission."
        lede="The calculator multiplies the price by the buy-side rate, then by 25%. The rate starts at 2% and you can change it. Figures are estimates only. Verify the actual buy-side commission and rebate amount with a licensed real estate agent. This is not financial, tax, or legal advice, and not an offer."
      />
      <p className="mt-6 max-w-3xl text-sm leading-relaxed text-forest-900">{CASHBACK_ELIGIBILITY_NOTE}</p>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">{BROKERAGE_ATTRIBUTION}</p>
      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <Panel>
          <CashbackCalculator initialPrice={689000} />
        </Panel>
        <Panel>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-700">NSREC disclosure</p>
          <h2 className="mt-2 font-serif text-2xl text-forest-950">How the estimate is meant to be read</h2>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-forest-900">
            {CASHBACK_TERMS.slice(0, 3).map((term) => (
              <li key={term}>{term}</li>
            ))}
          </ul>
          <Link className={`${btnGhost} mt-6`} href="/cashback/terms">
            Read the full rebate terms
          </Link>
          <Link className={`${btnGhost} mt-3`} href="/buyers">
            Nova Scotia buyer guides
          </Link>
        </Panel>
      </div>
    </Container>
  );
}
