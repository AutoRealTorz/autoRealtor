import type { Metadata } from "next";
import Link from "next/link";
import { Container, PageIntro, Panel, btnPrimary } from "@/components/ui";

export const metadata: Metadata = { title: "Claim link expired" };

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
