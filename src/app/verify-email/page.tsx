import type { Metadata } from "next";
import Link from "next/link";
import { resendEmailVerification } from "@/app/actions/auth";
import { Flash } from "@/components/flash";
import { TurnstileWidget } from "@/components/turnstile-widget";
import { Container, Field, PageIntro, Panel, btnPrimary, inputClass } from "@/components/ui";
import { isDemoModeEnabled } from "@/lib/demo-mode";
import { queryValue } from "@/lib/domain";
import { isResendConfigured } from "@/lib/messaging/resend";
import { authPageMetadata } from "@/lib/seo";

export const metadata: Metadata = authPageMetadata({
  title: "Verify your email",
  description: "Verify the email address for a Gondova buyer account.",
  path: "/verify-email",
});

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const sent = queryValue(params.sent) === "1";
  const demoToken = queryValue(params.demoToken);
  const demoMode = isDemoModeEnabled() && !isResendConfigured();

  return (
    <Container className="py-8 lg:py-12">
      <div className="mx-auto max-w-lg">
        <PageIntro
          eyebrow="Account"
          title={sent ? "Check your email to verify your account." : "Verify your email."}
          lede="Open the verification link we sent. If it expired, request another one with the email on the account."
        />
        <Panel className="mt-8">
          <div className="space-y-3">
            <Flash message={queryValue(params.error)} />
            {sent ? <Flash message="If that email can receive mail, a verification link is on its way." tone="ok" /> : null}
          </div>
          {demoMode ? (
            <p className="mt-4 text-sm leading-relaxed text-forest-900">
              Email delivery is in demo mode because Resend is not connected. The verification message is written to the
              message log.
            </p>
          ) : null}
          {demoMode && demoToken ? (
            <p className="mt-4 text-sm">
              Demo verification link:{" "}
              <Link className="font-semibold text-forest-800 underline-offset-4 hover:underline" href={`/verify-email/${demoToken}`}>
                Verify this account
              </Link>
            </p>
          ) : null}
          <form action={resendEmailVerification} className="mt-6 space-y-4">
            <input className="hidden" tabIndex={-1} autoComplete="off" name="companyWebsite" />
            <Field label="Email">
              <input className={inputClass} type="email" name="email" required autoComplete="email" />
            </Field>
            <TurnstileWidget />
            <button className={`${btnPrimary} w-full sm:w-auto`} type="submit">
              Resend verification email
            </button>
          </form>
          <p className="mt-4 text-sm text-muted">
            Already verified?{" "}
            <Link className="inline-flex min-h-11 items-center font-semibold text-forest-800 underline-offset-4 hover:underline" href="/login">
              Sign in
            </Link>
          </p>
        </Panel>
      </div>
    </Container>
  );
}
