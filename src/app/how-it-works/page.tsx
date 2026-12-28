import type { Metadata } from "next";
import Link from "next/link";
import { Container, PageIntro, Panel, btnGold, btnGhost } from "@/components/ui";
import { BROKERAGE_ATTRIBUTION, CASHBACK_DISCLAIMER, LAUNCH_AGENT_ROUTING } from "@/lib/copy";
import { pageMetadata } from "@/lib/seo";
import { CASHBACK_ELIGIBILITY_NOTE, HOW_IT_WORKS_ADVANTAGES, HOW_IT_WORKS_STEPS } from "@/lib/trust-content";

export const metadata: Metadata = pageMetadata({
  title: "How it works",
  description:
    "Browse Nova Scotia homes, book a showing with Milan Gonda of Keller Williams Select Realty, and follow the purchase through to cashback of 25% of the buy-side commission.",
  path: "/how-it-works",
});

export default function HowItWorksPage() {
  return (
    <Container className="py-12">
      <PageIntro
        eyebrow="Nova Scotia buyers"
        title="From first look to cashback."
        lede="Gondova is a buyer platform for map browsing, showing requests, and a written path through offer, inspection, and closing."
      />
      <p className="mt-6 max-w-3xl text-sm leading-relaxed text-forest-900">{LAUNCH_AGENT_ROUTING}</p>
      <ol className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {HOW_IT_WORKS_STEPS.map((item) => (
          <li key={item.step} className="rounded-3xl border border-forest-900/10 bg-white p-5">
            <p className="font-serif text-4xl text-gold-700">{item.step}</p>
            <h2 className="mt-2 font-serif text-2xl text-forest-950">{item.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{item.body}</p>
          </li>
        ))}
      </ol>

      <section className="mt-14">
        <h2 className="font-serif text-3xl text-forest-950">Why Gondova beats traditional browsing</h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
          Traditional browsing often means saving a listing on one site, calling around for a showing, and starting a new
          thread for every next step. Gondova keeps the search, the visit, and the file in one place.
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {HOW_IT_WORKS_ADVANTAGES.map((item) => (
            <Panel key={item.title}>
              <h3 className="font-serif text-2xl text-forest-950">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{item.body}</p>
            </Panel>
          ))}
        </div>
      </section>

      <Panel className="mt-10 max-w-3xl">
        <h2 className="font-serif text-2xl text-forest-950">Cashback disclosure</h2>
        <p className="mt-3 text-sm leading-relaxed text-forest-900">{CASHBACK_ELIGIBILITY_NOTE}</p>
        <p className="mt-3 text-sm leading-relaxed text-muted">{CASHBACK_DISCLAIMER}</p>
        <p className="mt-3 text-sm leading-relaxed text-muted">{BROKERAGE_ATTRIBUTION}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link className={btnGold} href="/listings">
            Browse homes
          </Link>
          <Link className={btnGhost} href="/cashback">
            Estimate cashback
          </Link>
          <Link className={btnGhost} href="/faq">
            Read the FAQ
          </Link>
          <Link className={btnGhost} href="/buyers">
            Buyer guides
          </Link>
        </div>
      </Panel>
    </Container>
  );
}
