import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { claimAccount } from "@/app/actions/auth";
import { Flash } from "@/components/flash";
import { Container, Field, PageIntro, Panel, btnPrimary, inputClass } from "@/components/ui";
import { findUserByClaimToken } from "@/lib/account-claim";
import { queryValue } from "@/lib/domain";
import { authPageMetadata } from "@/lib/seo";

export const metadata: Metadata = authPageMetadata({
  title: "Claim account",
  description: "Claim a Gondova account from a showing request.",
  path: "/claim",
});

export default async function ClaimAccountPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { token } = await params;
  if (token === "sent" || token === "invalid") redirect(`/claim/${token}`);
  const user = await findUserByClaimToken(token);
  const error = queryValue((await searchParams).error);

  return (
    <Container className="py-8 lg:py-12">
      <div className="mx-auto max-w-lg">
        <PageIntro
          eyebrow="Buyer account"
          title="Set a password to claim this account."
          lede="This verifies the email used on the showing request. After you save a password you will be signed in."
        />
        <Panel className="mt-8">
          <Flash message={error} />
          {!user ? (
            <p className="text-sm text-forest-900">That claim link is not valid or has expired.</p>
          ) : (
            <form action={claimAccount} className="mt-4 space-y-4">
              <input type="hidden" name="token" value={token} />
              <Field label="New password" hint="At least 8 characters.">
                <input className={inputClass} type="password" name="password" required minLength={8} autoComplete="new-password" />
              </Field>
              <button className={`${btnPrimary} w-full sm:w-auto`} type="submit">
                Claim account
              </button>
            </form>
          )}
        </Panel>
      </div>
    </Container>
  );
}
