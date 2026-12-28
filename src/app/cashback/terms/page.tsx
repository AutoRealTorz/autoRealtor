import type { Metadata } from "next";
import Link from "next/link";
import { Container, PageIntro, Panel, btnGhost } from "@/components/ui";
import { BROKERAGE_ATTRIBUTION, CASHBACK_DISCLAIMER, CASHBACK_TERMS } from "@/lib/copy";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Cashback terms",
  description:
    "Buyer rebate terms: NSREC rules, lender approval, written buyer representation agreement, and brokerage payment of rebates over $500.",
  path: "/cashback/terms",
});

export default function CashbackTermsPage() {
  return (
    <Container className="py-8 lg:py-12">
      <div className="mx-auto max-w-3xl">
        <PageIntro
          eyebrow="NSREC disclosure"
          title="Buyer rebate terms"
          lede="These sample terms sit one click from every cashback figure, as advertised incentives need their details and conditions."
        />
        <Panel className="mt-8">
          <ol className="list-decimal space-y-3 pl-5 text-sm leading-relaxed text-forest-900">
            {CASHBACK_TERMS.map((term) => (
              <li key={term}>{term}</li>
            ))}
          </ol>
          <p className="mt-6 text-sm leading-relaxed text-muted">{CASHBACK_DISCLAIMER}</p>
          <p className="mt-4 text-sm leading-relaxed text-muted">{BROKERAGE_ATTRIBUTION}</p>
          <Link className={`${btnGhost} mt-6`} href="/cashback">
            Back to the calculator
          </Link>
        </Panel>
      </div>
    </Container>
  );
}
