import type { Metadata } from "next";
import Link from "next/link";
import { Container, PageIntro, Panel, btnPrimary } from "@/components/ui";
import { authPageMetadata } from "@/lib/seo";

export const metadata: Metadata = authPageMetadata({
  title: "Claim link expired",
  description: "This Gondova account claim link is invalid or expired.",
  path: "/claim/invalid",
});

export default function ClaimInvalidPage() {
  return (
    <Container className="py-8 lg:py-12">
      <div className="mx-auto max-w-lg">
        <PageIntro
          eyebrow="Buyer account"
          title="That claim link is not valid."
          lede="Request a new showing or ask for a fresh claim email."
        />
        <Panel className="mt-8">
          <Link className={btnPrimary} href="/listings">
            Back to search
          </Link>
        </Panel>
      </div>
    </Container>
  );
}
