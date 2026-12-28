import type { Metadata } from "next";
import Link from "next/link";
import { requestPasswordReset } from "@/app/actions/auth";
import { Flash } from "@/components/flash";
import { TurnstileWidget } from "@/components/turnstile-widget";
import { Container, Field, PageIntro, Panel, btnPrimary, inputClass } from "@/components/ui";
import { queryValue } from "@/lib/domain";
import { authPageMetadata } from "@/lib/seo";

export const metadata: Metadata = authPageMetadata({
  title: "Reset password",
  description: "Request a Gondova password reset email.",
  path: "/reset-password",
});

export default async function ResetPasswordRequestPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return (
    <Container className="py-8 lg:py-12">
      <div className="mx-auto max-w-lg">
        <PageIntro
          eyebrow="Account"
          title="Reset your password."
          lede="If that email belongs to a verified account, a reset link is written to the demo message log."
        />
        <Panel className="mt-8">
          <Flash message={queryValue(params.error)} />
          {queryValue(params.sent) === "1" ? (
            <Flash message="If that email can receive mail, a reset link is on its way." tone="ok" />
          ) : (
            <form action={requestPasswordReset} className="mt-4 space-y-4">
              <input className="hidden" tabIndex={-1} autoComplete="off" name="companyWebsite" />
              <Field label="Email">
                <input className={inputClass} type="email" name="email" required autoComplete="email" />
              </Field>
              <TurnstileWidget />
              <button className={`${btnPrimary} w-full sm:w-auto`} type="submit">
                Send reset link
              </button>
            </form>
          )}
          <p className="mt-4 text-sm text-muted">
            Remembered it?{" "}
            <Link className="inline-flex min-h-11 items-center font-semibold text-forest-800 underline-offset-4 hover:underline" href="/login">
              Sign in
            </Link>
          </p>
        </Panel>
      </div>
    </Container>
  );
}
