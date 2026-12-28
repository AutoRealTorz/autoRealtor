import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { Container, PageIntro, Panel, btnGhost, btnGold } from "@/components/ui";
import type { BuyerLanding } from "@/lib/buyer-landings";
import { BUYER_LANDING_NAV } from "@/lib/buyer-landings";
import { BROKERAGE_ATTRIBUTION, CASHBACK_DISCLAIMER, LAUNCH_AGENT_ROUTING } from "@/lib/copy";
import { publishedNsrecLicenceNumber } from "@/lib/licence";
import { absoluteUrl, faqPageJsonLd } from "@/lib/seo";

export function BuyerLandingView({ landing }: { landing: BuyerLanding }) {
  const licence = publishedNsrecLicenceNumber();
  const pageUrl = absoluteUrl(landing.path);
  const faq = faqPageJsonLd(landing.faqs);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: landing.title,
        description: landing.description,
      },
      {
        "@type": "RealEstateAgent",
        name: "Milan Gonda",
        url: pageUrl,
        areaServed: landing.areaServed,
        worksFor: {
          "@type": "Organization",
          name: "Keller Williams Select Realty",
        },
        ...(licence ? { identifier: licence } : {}),
      },
      {
        "@type": faq["@type"],
        mainEntity: faq.mainEntity,
      },
    ],
  };

  return (
    <Container className="py-8 lg:py-12">
      <JsonLd data={jsonLd} />
      <PageIntro eyebrow={landing.eyebrow} title={landing.heading} lede={landing.lede} />
      <p className="mt-6 max-w-3xl text-sm leading-relaxed text-forest-900">{LAUNCH_AGENT_ROUTING}</p>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">{BROKERAGE_ATTRIBUTION}</p>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {landing.sections.map((section) => (
          <Panel key={section.title}>
            <h2 className="font-serif text-2xl text-forest-950">{section.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-forest-900">{section.body}</p>
          </Panel>
        ))}
      </div>
      <section className="mt-12">
        <h2 className="font-serif text-3xl text-forest-950">Questions buyers ask</h2>
        <div className="mt-4 grid max-w-3xl gap-4">
          {landing.faqs.map((item) => (
            <Panel key={item.question}>
              <h3 className="font-serif text-xl text-forest-950">{item.question}</h3>
              <p className="mt-3 text-sm leading-relaxed text-forest-900">{item.answer}</p>
            </Panel>
          ))}
        </div>
      </section>
      <p className="mt-8 max-w-3xl text-sm leading-relaxed text-muted">{CASHBACK_DISCLAIMER}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link className={btnGold} href="/listings">
          Search homes
        </Link>
        <Link className={btnGhost} href="/cashback">
          Estimate cashback
        </Link>
        <Link className={btnGhost} href="/cashback/terms">
          Rebate terms
        </Link>
      </div>
      <nav className="mt-10" aria-label="Other buyer guides">
        <p className="text-sm font-semibold text-forest-950">Other Nova Scotia buyer guides</p>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
          {BUYER_LANDING_NAV.filter((item) => item.href !== landing.path).map((item) => (
            <li key={item.href}>
              <Link className="font-semibold text-forest-800 underline-offset-4 hover:underline" href={item.href}>
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </Container>
  );
}
