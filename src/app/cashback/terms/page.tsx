import type { Metadata } from "next";
import { Container, PageIntro, Panel } from "@/components/ui";
import { BROKERAGE_ATTRIBUTION, CASHBACK_DISCLAIMER, CASHBACK_TERMS } from "@/lib/copy";

export const metadata: Metadata = { title: "Cashback terms" };

export default function CashbackTermsPage() {
  return (
    <Container className="py-12">
      <PageIntro
        eyebrow="NSREC disclosure"
        title="Buyer rebate terms"
        lede="These sample terms sit one click from every cashback figure, as advertised incentives need their details and conditions."
      />
      <Panel className="mt-8 max-w-3xl">
        <ol className="list-decimal space-y-3 pl-5 text-sm leading-relaxed text-forest-900">
          {CASHBACK_TERMS.map((term) => (
            <li key={term}>{term}</li>
          ))}
        </ol>
        <p className="mt-6 text-sm leading-relaxed text-muted">{CASHBACK_DISCLAIMER}</p>
        <p className="mt-4 text-sm leading-relaxed text-muted">{BROKERAGE_ATTRIBUTION}</p>
      </Panel>
    </Container>
  );
}
