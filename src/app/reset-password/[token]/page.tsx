import type { Metadata } from "next";
import { resetPassword } from "@/app/actions/auth";
import { Flash } from "@/components/flash";
import { Container, Field, PageIntro, Panel, btnPrimary, inputClass } from "@/components/ui";
import { findUserByResetToken } from "@/lib/account-claim";
import { queryValue } from "@/lib/domain";
import { authPageMetadata } from "@/lib/seo";

export const metadata: Metadata = authPageMetadata({
  title: "Choose a new password",
  description: "Choose a new password for a Gondova account.",
  path: "/reset-password",
});

export default async function ResetPasswordPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { token } = await params;
  const user = await findUserByResetToken(token);
  const error = queryValue((await searchParams).error);

  return (
    <Container className="py-8 lg:py-12">
      <div className="mx-auto max-w-lg">
        <PageIntro eyebrow="Account" title="Choose a new password." lede="The reset link expires after one hour." />
        <Panel className="mt-8">
          <Flash message={error} />
          {!user ? (
            <p className="text-sm text-forest-900">That reset link is not valid or has expired.</p>
          ) : (
            <form action={resetPassword} className="mt-4 space-y-4">
              <input type="hidden" name="token" value={token} />
              <Field label="New password" hint="At least 8 characters.">
                <input className={inputClass} type="password" name="password" required minLength={8} autoComplete="new-password" />
              </Field>
              <button className={`${btnPrimary} w-full sm:w-auto`} type="submit">
                Save password
              </button>
            </form>
          )}
        </Panel>
      </div>
    </Container>
  );
}
