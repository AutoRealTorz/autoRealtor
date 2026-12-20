import type { Metadata } from "next";
import Link from "next/link";
import { LegalSections } from "@/components/legal-sections";
import { Container, PageIntro } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";
import { PRIVACY_SECTIONS } from "@/lib/trust-content";

export const metadata: Metadata = pageMetadata({
  title: "Privacy policy",
  description:
    "How Gondova handles personal information under PIPEDA and CASL, including showing requests, email and SMS alerts, unsubscribe, and account deletion.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <Container className="py-12">
      <PageIntro
        eyebrow="PIPEDA and CASL"
        title="Privacy policy"
        lede="Last updated 20 December 2026. Gondova uses personal information to run showings, buyer files, and optional alerts. You can unsubscribe or ask us to delete an account."
      />
      <LegalSections sections={PRIVACY_SECTIONS} />
      <p className="mt-8 max-w-3xl text-sm leading-relaxed text-muted">
        Contact{" "}
        <a className="font-semibold text-forest-800 underline-offset-4 hover:underline" href="mailto:hello@gondova.ca">
          hello@gondova.ca
        </a>
        . See also the{" "}
        <Link className="font-semibold text-forest-800 underline-offset-4 hover:underline" href="/terms">
          terms of use
        </Link>{" "}
        and{" "}
        <Link className="font-semibold text-forest-800 underline-offset-4 hover:underline" href="/faq">
          FAQ
        </Link>
        .
      </p>
    </Container>
  );
}
