import type { Metadata } from "next";
import Link from "next/link";
import { verifyEmail } from "@/app/actions/auth";
import { Flash } from "@/components/flash";
import { Container, PageIntro, Panel, btnPrimary } from "@/components/ui";
import { queryValue } from "@/lib/domain";
import { findUserByEmailVerifyToken } from "@/lib/email-verification";
import { authPageMetadata } from "@/lib/seo";

export const metadata: Metadata = authPageMetadata({
  title: "Confirm your email",
  description: "Confirm the email address for a Gondova buyer account.",
  path: "/verify-email",
});

export default async function VerifyEmailTokenPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { token } = await params;
  const user = await findUserByEmailVerifyToken(token);
  const error = queryValue((await searchParams).error);

  return (
    <Container className="py-8 lg:py-12">
      <div className="mx-auto max-w-lg">
        <PageIntro
          eyebrow="Account"
          title="Confirm your email."
          lede="This link expires after 24 hours. Confirming signs you in to the buyer portal."
        />
        <Panel className="mt-8">
          <Flash message={error} />
          {!user ? (
            <div className="space-y-4">
              <p className="text-sm text-forest-900">That verification link is not valid or has expired.</p>
              <Link className="inline-flex min-h-11 items-center font-semibold text-forest-800 underline-offset-4 hover:underline" href="/verify-email">
                Request a new verification email
              </Link>
            </div>
          ) : (
            <form action={verifyEmail} className="mt-4 space-y-4">
              <input type="hidden" name="token" value={token} />
              <button className={`${btnPrimary} w-full sm:w-auto`} type="submit">
                Verify email and continue
              </button>
            </form>
          )}
        </Panel>
      </div>
    </Container>
  );
}
