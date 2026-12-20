import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { login } from "@/app/actions/auth";
import { DemoSignIn } from "@/components/demo-sign-in";
import { Flash } from "@/components/flash";
import { Logo } from "@/components/marks";
import { TurnstileWidget } from "@/components/turnstile-widget";
import { Container, Field, PageIntro, Panel, btnPrimary, inputClass } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { isDemoModeEnabled } from "@/lib/demo-mode";
import { homeForRole, queryValue, safeNext } from "@/lib/domain";
import { DEMO_PASSWORD } from "@/lib/sample-data";

export const metadata: Metadata = { title: "Sign in" };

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
    <Container className="py-12">
      <div className="mb-6">
        <Logo tone="light" />
      </div>
      <PageIntro
        eyebrow={demoMode ? "Demo access" : "Account"}
        title={demoMode ? "Sign in as a buyer, an agent, or the admin." : "Sign in to Gondova."}
        lede={
          demoMode
            ? `Every seeded account uses the password ${DEMO_PASSWORD}. These are sample demo accounts, not live brokerage logins. New buyers can register.`
            : "Use the email and password for your buyer, agent, or admin account."
        }
      />
      <div className={`mt-8 grid gap-6 ${demoMode ? "lg:grid-cols-[0.8fr_1.2fr]" : ""}`}>
        <Panel>
          <h2 className="font-serif text-2xl text-forest-950">Email and password</h2>
          <Flash message={queryValue(params.error)} />
          {queryValue(params.reset) === "1" ? <Flash message="Password updated. Sign in with the new password." tone="ok" /> : null}
          {queryValue(params.unverified) === "1" ? (
            <p className="mt-3 text-sm">
              <Link className="font-semibold text-forest-800 underline-offset-4 hover:underline" href="/verify-email">
                Resend the verification email
              </Link>
            </p>
          ) : null}
          <form action={login} className="mt-4 space-y-4">
            {next ? <input type="hidden" name="next" value={next} /> : null}
            <input className="hidden" tabIndex={-1} autoComplete="off" name="companyWebsite" />
            <Field label="Email">
              <input className={inputClass} type="email" name="email" required autoComplete="username" />
            </Field>
            <Field label="Password">
              <input className={inputClass} type="password" name="password" required autoComplete="current-password" />
            </Field>
            <TurnstileWidget />
            <button className={btnPrimary} type="submit">
              Sign in
            </button>
          </form>
          <p className="mt-4 text-sm text-muted">
            New buyer?{" "}
            <Link className="inline-flex min-h-11 items-center font-semibold text-forest-800 underline-offset-4 hover:underline" href="/register">
              Create an account
            </Link>
            {" · "}
            <Link className="inline-flex min-h-11 items-center font-semibold text-forest-800 underline-offset-4 hover:underline" href="/reset-password">
              Forgot password
            </Link>
            {" · "}
            <Link className="inline-flex min-h-11 items-center font-semibold text-forest-800 underline-offset-4 hover:underline" href="/verify-email">
              Verify email
            </Link>
          </p>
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
