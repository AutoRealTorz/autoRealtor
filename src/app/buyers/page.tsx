import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { Container, PageIntro, Panel, btnGold } from "@/components/ui";
import { BUYER_LANDINGS } from "@/lib/buyer-landings";
import { BROKERAGE_ATTRIBUTION, CASHBACK_VERIFY_NOTE, LAUNCH_AGENT_ROUTING } from "@/lib/copy";
import { absoluteUrl, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Nova Scotia buyer guides",
  description:
    "Halifax, Bedford, Dartmouth, Sackville, Waverley, Fall River, and military relocation buyer guides. Cashback is an estimate of 25% of the buy-side commission.",
  path: "/buyers",
});

export default function BuyersHubPage() {
  return (
    <Container className="py-8 lg:py-12">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: "Nova Scotia buyer guides",
          url: absoluteUrl("/buyers"),
          description:
            "Buyer guides for Halifax and nearby Nova Scotia communities, with an estimated cashback of 25% of the buy-side commission.",
        }}
      />
      <PageIntro
        eyebrow="Nova Scotia buyers"
        title="Buyer guides for Halifax and nearby communities."
        lede="Plain-language pages for showings, rebate conditions, and military relocation. No invented prices or partner names."
      />
      <p className="mt-6 max-w-3xl text-sm leading-relaxed text-forest-900">{LAUNCH_AGENT_ROUTING}</p>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">{BROKERAGE_ATTRIBUTION}</p>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">{CASHBACK_VERIFY_NOTE}</p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {BUYER_LANDINGS.map((landing) => (
          <Panel key={landing.slug}>
            <h2 className="font-serif text-2xl text-forest-950">{landing.navLabel}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{landing.description}</p>
            <Link className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-forest-800 underline-offset-4 hover:underline" href={landing.path}>
              Read the {landing.navLabel} guide
            </Link>
          </Panel>
        ))}
      </div>
      <Link className={`${btnGold} mt-8`} href="/listings">
        Search homes
      </Link>
    </Container>
  );
}
