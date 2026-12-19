import type { Metadata } from "next";
import Link from "next/link";
import { Container, PageIntro, Panel, btnPrimary } from "@/components/ui";

export const metadata: Metadata = { title: "Claim link expired" };

export default function ClaimInvalidPage() {
  return (
    <Container className="py-12">
      <PageIntro title="That claim link is not valid." lede="Request a new showing or ask for a fresh claim email." />
      <Panel className="mt-8 max-w-xl">
        <Link className={btnPrimary} href="/listings">
          Back to search
        </Link>
      </Panel>
    </Container>
  );
}
