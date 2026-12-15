import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { login } from "@/app/actions/auth";
import { DemoSignIn } from "@/components/demo-sign-in";
import { Flash } from "@/components/flash";
import { Container, Field, PageIntro, Panel, btnPrimary, inputClass } from "@/components/ui";
import { getSession } from "@/lib/auth";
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

  return (
    <Container className="py-12">
      <PageIntro
        eyebrow="Demo access"
        title="Sign in as a buyer, a realtor, or the admin."
        lede={`Every seeded account uses the password ${DEMO_PASSWORD}. New buyers can register. Realtor profiles in this demo are the four sample licensees.`}
      />
      <div className="mt-8 grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <Panel>
          <h2 className="font-serif text-2xl text-forest-950">Email and password</h2>
          <Flash message={queryValue(params.error)} />
          <form action={login} className="mt-4 space-y-4">
            {next ? <input type="hidden" name="next" value={next} /> : null}
            <Field label="Email">
              <input className={inputClass} type="email" name="email" required autoComplete="username" />
            </Field>
            <Field label="Password">
              <input className={inputClass} type="password" name="password" required autoComplete="current-password" />
            </Field>
            <button className={btnPrimary} type="submit">
              Sign in
            </button>
          </form>
          <p className="mt-4 text-sm text-muted">
            New buyer?{" "}
            <Link className="font-semibold text-forest-800 underline-offset-4 hover:underline" href="/register">
              Create an account
            </Link>
          </p>
        </Panel>
        <div>
          <h2 className="font-serif text-2xl text-forest-950">Sample accounts</h2>
          <p className="mt-2 text-sm text-muted">One click signs you in. The password is the public demo password.</p>
          <div className="mt-4">
            <DemoSignIn next={next ?? undefined} />
          </div>
        </div>
      </div>
    </Container>
  );
}
