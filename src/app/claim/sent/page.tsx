import type { Metadata } from "next";
import Link from "next/link";
import { Container, PageIntro, Panel, btnPrimary } from "@/components/ui";
import { isDemoModeEnabled } from "@/lib/demo-mode";
import { queryValue } from "@/lib/domain";
import { authPageMetadata } from "@/lib/seo";

export const metadata: Metadata = authPageMetadata({
  title: "Claim your account",
  description: "Check your email to claim a Gondova account.",
  path: "/claim/sent",
});

export default async function ClaimSentPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const claim = queryValue(params.claim);
  const demoMode = isDemoModeEnabled();

  return (
    <Container className="py-8 lg:py-12">
      <div className="mx-auto max-w-lg">
        <PageIntro
          eyebrow="Showing request"
          title="Check your email to claim the buyer account."
          lede="The showing request is recorded. You are not signed in yet. Open the claim link, set a password, and then you can track the visit."
        />
        <Panel className="mt-8">
          <p className="text-sm leading-relaxed text-forest-900">
            {demoMode
              ? "The claim link is written to the message log while email delivery is in demo mode. The link expires in 24 hours."
              : "Check your email for the claim link. The link expires in 24 hours."}
          </p>
          {demoMode && claim ? (
            <p className="mt-4 text-sm">
              Demo claim link:{" "}
              <Link className="break-all font-semibold text-forest-800 underline-offset-4 hover:underline" href={`/claim/${claim}`}>
                Set a password and claim the account
              </Link>
            </p>
          ) : null}
          <Link className={`${btnPrimary} mt-6`} href="/listings">
            Back to search
          </Link>
        </Panel>
      </div>
    </Container>
  );
}
