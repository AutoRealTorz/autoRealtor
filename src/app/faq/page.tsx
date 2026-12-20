import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { Container, PageIntro, Panel } from "@/components/ui";
import { faqPageJsonLd, pageMetadata } from "@/lib/seo";
import { AGENT_FAQS, BUYER_FAQS, CASHBACK_ELIGIBILITY_NOTE } from "@/lib/trust-content";

export const metadata: Metadata = pageMetadata({
  title: "FAQ",
  description:
    "Nova Scotia buyer and agent questions about Gondova cashback, lender rules, NSREC advertising, showing dispatch, privacy, and sample listing data.",
  path: "/faq",
});

export default function FaqPage() {
  return (
    <Container className="py-12">
      <JsonLd data={faqPageJsonLd([...BUYER_FAQS, ...AGENT_FAQS])} />
      <PageIntro
        eyebrow="Buyers and agents"
        title="Questions, answered plainly."
        lede="Practical notes on cashback, showings, privacy, and Nova Scotia rules. This is general information, not legal, tax, or lending advice."
      />
      <p className="mt-6 max-w-3xl text-sm leading-relaxed text-forest-900">{CASHBACK_ELIGIBILITY_NOTE}</p>

      <FaqGroup title="Buyer questions" items={BUYER_FAQS} />
      <FaqGroup title="Agent and brokerage questions" items={AGENT_FAQS} />

      <p className="mt-10 text-sm text-muted">
        Still unsure? Email{" "}
        <a className="font-semibold text-forest-800 underline-offset-4 hover:underline" href="mailto:hello@gondova.ca">
          hello@gondova.ca
        </a>{" "}
        or read the{" "}
        <Link className="font-semibold text-forest-800 underline-offset-4 hover:underline" href="/privacy">
          privacy policy
        </Link>{" "}
        and{" "}
        <Link className="font-semibold text-forest-800 underline-offset-4 hover:underline" href="/terms">
          terms of use
        </Link>
        .
      </p>
    </Container>
  );
}

function FaqGroup({
  title,
  items,
}: {
  title: string;
  items: readonly { question: string; answer: string }[];
}) {
  return (
    <section className="mt-10">
      <h2 className="font-serif text-3xl text-forest-950">{title}</h2>
      <div className="mt-4 grid max-w-3xl gap-4">
        {items.map((item) => (
          <Panel key={item.question}>
            <h3 className="font-serif text-xl text-forest-950">{item.question}</h3>
            <p className="mt-3 text-sm leading-relaxed text-forest-900">{item.answer}</p>
          </Panel>
        ))}
      </div>
    </section>
  );
}
