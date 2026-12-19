import type { Metadata } from "next";
import { resetPassword } from "@/app/actions/auth";
import { Flash } from "@/components/flash";
import { Container, Field, PageIntro, Panel, btnPrimary, inputClass } from "@/components/ui";
import { findUserByResetToken } from "@/lib/account-claim";
import { queryValue } from "@/lib/domain";

export const metadata: Metadata = { title: "Choose a new password" };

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
    <Container className="py-12">
      <PageIntro title="Choose a new password." lede="The reset link expires after one hour." />
      <Panel className="mt-8 max-w-lg">
        <Flash message={error} />
        {!user ? (
          <p className="text-sm text-forest-900">That reset link is not valid or has expired.</p>
        ) : (
          <form action={resetPassword} className="mt-4 space-y-4">
            <input type="hidden" name="token" value={token} />
            <Field label="New password" hint="At least 8 characters.">
              <input className={inputClass} type="password" name="password" required minLength={8} autoComplete="new-password" />
            </Field>
            <button className={btnPrimary} type="submit">
              Save password
            </button>
          </form>
        )}
      </Panel>
    </Container>
  );
}
