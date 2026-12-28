import type { Metadata } from "next";
import { unsubscribeCommercial } from "@/app/actions/searches";
import { Flash } from "@/components/flash";
import { Container, PageIntro, Panel, btnPrimary } from "@/components/ui";
import { prisma } from "@/lib/db";
import { queryValue } from "@/lib/domain";
import { senderIdentification } from "@/lib/casl";
import { maskEmail } from "@/lib/privacy";
import { authPageMetadata } from "@/lib/seo";

export const metadata: Metadata = authPageMetadata({
  title: "Unsubscribe",
  description: "Unsubscribe from Gondova commercial email or SMS alerts.",
  path: "/unsubscribe",
});

export default async function UnsubscribePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { token } = await params;
  const done = queryValue((await searchParams).done) === "1";
  const user = token === "invalid" ? null : await prisma.user.findUnique({ where: { unsubscribeToken: token } });

  return (
    <Container className="py-12">
      <PageIntro
        eyebrow="CASL"
        title="Unsubscribe"
        lede="This one-click action stops commercial alerts and marketing. Transactional showing confirmations may still be sent."
      />
      <Panel className="mt-8 max-w-xl">
        {done ? <Flash message="You are unsubscribed from commercial messages." tone="ok" /> : null}
        {!user ? (
          <p className="text-sm text-forest-900">That unsubscribe link is not valid.</p>
        ) : (
          <>
            <p className="text-sm text-forest-900">Unsubscribe {maskEmail(user.email)} from saved-search alerts and marketing.</p>
            <p className="mt-3 whitespace-pre-wrap text-sm text-muted">{senderIdentification()}</p>
            {!done ? (
              <form action={unsubscribeCommercial} className="mt-4">
                <input type="hidden" name="token" value={token} />
                <button className={btnPrimary} type="submit">
                  Unsubscribe now
                </button>
              </form>
            ) : null}
          </>
        )}
      </Panel>
    </Container>
  );
}
