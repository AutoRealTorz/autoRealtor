import type { Metadata } from "next";
import Link from "next/link";
import { LegalSections } from "@/components/legal-sections";
import { Container, PageIntro } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";
import { TERMS_SECTIONS } from "@/lib/trust-content";

export const metadata: Metadata = pageMetadata({
  title: "Terms of use",
  description:
    "Plain-English Gondova terms, including Nova Scotia real estate disclaimers, sample listing data, and cashback eligibility for 25% of the buy-side commission.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <Container className="py-12">
      <PageIntro
        eyebrow="Plain English"
        title="Terms of use"
        lede="Last updated 20 December 2026. These terms cover browsing, showings, sample listing data, and cashback eligibility on gondova.ca."
      />
      <LegalSections sections={TERMS_SECTIONS} />
      <p className="mt-8 max-w-3xl text-sm leading-relaxed text-muted">
        Rebate details also live on the{" "}
        <Link className="font-semibold text-forest-800 underline-offset-4 hover:underline" href="/cashback/terms">
          cashback terms
        </Link>
        . Privacy practices are in the{" "}
        <Link className="font-semibold text-forest-800 underline-offset-4 hover:underline" href="/privacy">
          privacy policy
        </Link>
        .
      </p>
    </Container>
  );
}
