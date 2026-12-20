import type { Metadata } from "next";
import { requestPasswordReset } from "@/app/actions/auth";
import { Flash } from "@/components/flash";
import { TurnstileWidget } from "@/components/turnstile-widget";
import { Container, Field, PageIntro, Panel, btnPrimary, inputClass } from "@/components/ui";
import { queryValue } from "@/lib/domain";

export const metadata: Metadata = { title: "Reset password" };

export default async function ResetPasswordRequestPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return (
    <Container className="py-12">
      <PageIntro
        eyebrow="Account"
        title="Reset your password."
        lede="If that email belongs to a verified account, a reset link is written to the demo message log."
      />
      <Panel className="mt-8 max-w-lg">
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
            <button className={btnPrimary} type="submit">
              Send reset link
            </button>
          </form>
        )}
      </Panel>
    </Container>
  );
}
