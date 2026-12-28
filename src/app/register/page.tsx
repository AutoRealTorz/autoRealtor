import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { register } from "@/app/actions/auth";
import { Flash } from "@/components/flash";
import { TurnstileWidget } from "@/components/turnstile-widget";
import { Container, Field, PageIntro, Panel, btnPrimary, inputClass } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { BROKERAGE_ATTRIBUTION, WWREI_TEXT } from "@/lib/copy";
import { isDemoModeEnabled } from "@/lib/demo-mode";
import { homeForRole, queryValue } from "@/lib/domain";
import { authPageMetadata } from "@/lib/seo";

export const metadata: Metadata = authPageMetadata({
  title: "Create a buyer account",
  description: "Create a Gondova buyer account to save homes, request showings, and follow a purchase file.",
  path: "/register",
});

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (session) redirect(homeForRole(session.role));
  const error = queryValue((await searchParams).error);
  const demoMode = isDemoModeEnabled();

  return (
    <Container className="py-8 lg:py-12">
      <div className="mx-auto max-w-lg">
        <PageIntro
          eyebrow="Buyers"
          title="Create a buyer account."
          lede={
            demoMode
              ? "Registration is for buyers. After you create an account, verify the email we send before signing in. Sample agent and admin accounts exist only while demo mode is on."
              : "Registration is for buyers. After you create an account, verify the email we send before signing in."
          }
        />
        <Panel className="mt-8">
          <Flash message={error} />
          <form action={register} className="mt-4 space-y-4">
            <input className="hidden" tabIndex={-1} autoComplete="off" name="companyWebsite" />
            <Field label="Name">
              <input className={inputClass} name="name" required autoComplete="name" />
            </Field>
            <Field label="Email">
              <input className={inputClass} type="email" name="email" required autoComplete="email" />
            </Field>
            <Field label="Password" hint="At least 8 characters.">
              <input className={inputClass} type="password" name="password" required minLength={8} autoComplete="new-password" />
            </Field>
            <label className="flex min-h-11 items-start gap-3 text-sm leading-relaxed text-forest-900">
              <input className="mt-1 h-5 w-5 shrink-0" type="checkbox" name="wwrei" required />
              <span>{WWREI_TEXT}</span>
            </label>
            <p className="text-xs leading-relaxed text-muted">{BROKERAGE_ATTRIBUTION}</p>
            <TurnstileWidget />
            <button className={`${btnPrimary} w-full sm:w-auto`} type="submit">
              Create account
            </button>
          </form>
          <p className="mt-4 text-sm text-muted">
            Already have an account?{" "}
            <Link className="inline-flex min-h-11 items-center font-semibold text-forest-800 underline-offset-4 hover:underline" href="/login">
              Sign in
            </Link>
          </p>
        </Panel>
      </div>
    </Container>
  );
}
