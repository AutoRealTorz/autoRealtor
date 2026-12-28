import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { login } from "@/app/actions/auth";
import { DemoSignIn } from "@/components/demo-sign-in";
import { Flash } from "@/components/flash";
import { TurnstileWidget } from "@/components/turnstile-widget";
import { AuthLinks, Container, Field, PageIntro, Panel, btnPrimary, inputClass } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { isDemoModeEnabled } from "@/lib/demo-mode";
import { homeForRole, queryValue, safeNext } from "@/lib/domain";
import { DEMO_PASSWORD } from "@/lib/sample-data";
import { authPageMetadata } from "@/lib/seo";

export const metadata: Metadata = authPageMetadata({
  title: "Sign in",
  description: "Sign in to a Gondova buyer, agent, or admin account.",
  path: "/login",
});

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const session = await getSession();
  const next = safeNext(queryValue(params.next) || null);
  if (session) redirect(next ?? homeForRole(session.role));
  const demoMode = isDemoModeEnabled();

  return (
    <Container className="py-8 lg:py-12">
      <PageIntro
        eyebrow={demoMode ? "Demo access" : "Account"}
        title={demoMode ? "Sign in as a buyer, an agent, or the admin." : "Sign in to Gondova."}
        lede={
          demoMode
            ? `Every seeded account uses the password ${DEMO_PASSWORD}. These are sample demo accounts, not live brokerage logins. New buyers can register.`
            : "Use the email and password for your buyer, agent, or admin account."
        }
      />
      <div className={`mt-8 grid items-start gap-6 ${demoMode ? "lg:grid-cols-[minmax(0,22rem)_1fr]" : "max-w-lg"}`}>
        <Panel>
          <h2 className="font-serif text-2xl text-forest-950">Email and password</h2>
          <div className="mt-4 space-y-3">
            <Flash message={queryValue(params.error)} />
            {queryValue(params.reset) === "1" ? <Flash message="Password updated. Sign in with the new password." tone="ok" /> : null}
            {queryValue(params.unverified) === "1" ? (
              <p className="text-sm">
                <Link className="font-semibold text-forest-800 underline-offset-4 hover:underline" href="/verify-email">
                  Resend the verification email
                </Link>
              </p>
            ) : null}
          </div>
          <form action={login} className="mt-4 space-y-4">
            {next ? <input type="hidden" name="next" value={next} /> : null}
            <input className="hidden" tabIndex={-1} autoComplete="off" name="companyWebsite" />
            <Field label="Email" invalid={Boolean(queryValue(params.error))}>
              <input className={inputClass} type="email" name="email" required autoComplete="username" />
            </Field>
            <Field label="Password" invalid={Boolean(queryValue(params.error))}>
              <input className={inputClass} type="password" name="password" required autoComplete="current-password" />
            </Field>
            <TurnstileWidget />
            <button className={`${btnPrimary} w-full sm:w-auto`} type="submit">
              Sign in
            </button>
          </form>
          <AuthLinks>
            <span>New buyer?</span>
            <Link className="inline-flex min-h-11 items-center font-semibold text-forest-800 underline-offset-4 hover:underline" href="/register">
              Create an account
            </Link>
            <Link className="inline-flex min-h-11 items-center font-semibold text-forest-800 underline-offset-4 hover:underline" href="/reset-password">
              Forgot password
            </Link>
            <Link className="inline-flex min-h-11 items-center font-semibold text-forest-800 underline-offset-4 hover:underline" href="/verify-email">
              Verify email
            </Link>
          </AuthLinks>
        </Panel>
        {demoMode ? (
          <div>
            <h2 className="font-serif text-2xl text-forest-950">Sample accounts</h2>
            <p className="mt-2 text-sm text-muted">One click signs you in. The password is the public demo password.</p>
            <div className="mt-4">
              <DemoSignIn next={next ?? undefined} />
            </div>
          </div>
        ) : null}
      </div>
    </Container>
  );
}
