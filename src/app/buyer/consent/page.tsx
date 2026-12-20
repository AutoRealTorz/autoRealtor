import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { grantExpressAlertConsent, unsubscribeCommercial } from "@/app/actions/searches";
import { Flash } from "@/components/flash";
import { Container, PageIntro, Panel, btnDanger, btnPrimary } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { EXPRESS_ALERT_CONSENT_TEXT, consentStatusLabel, senderIdentification } from "@/lib/casl";
import { prisma } from "@/lib/db";
import { ROLES, homeForRole, queryValue } from "@/lib/domain";
import { formatHalifax } from "@/lib/time";

export const metadata: Metadata = { title: "CASL consent" };

export default async function ConsentCentrePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (!session) redirect("/login?next=/buyer/consent");
  if (session.role !== ROLES.BUYER) redirect(homeForRole(session.role));
  const query = await searchParams;

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: session.userId },
    include: { consents: { orderBy: { createdAt: "desc" } } },
  });
  const wwrei = user.consents.find((consent) => consent.kind === "WWREI" && !consent.withdrawnAt);
  const status = consentStatusLabel(
    user.consents.map((consent) => ({
      kind: consent.kind,
      consentType: consent.consentType,
      purpose: consent.purpose,
      expiresAt: consent.expiresAt,
      withdrawnAt: consent.withdrawnAt,
      createdAt: consent.createdAt,
    })),
  );

  return (
    <Container className="py-12">
      <PageIntro
        eyebrow="CASL"
        title="Consent centre"
        lede="Showing inquiries record six-month implied consent. Ongoing alerts and marketing need express opt-in, sender identification, and a working unsubscribe."
      />
      {queryValue(query.saved) === "1" ? (
        <div className="mt-4">
          <Flash message="Express consent recorded." tone="ok" />
        </div>
      ) : null}
      {queryValue(query.error) ? (
        <div className="mt-4">
          <Flash message={queryValue(query.error)} />
        </div>
      ) : null}

      <Panel className="mt-8">
        <h2 className="font-serif text-2xl text-forest-950">Working With the Real Estate Industry</h2>
        {wwrei ? (
          <>
            <p className="mt-2 text-sm text-forest-900">Acknowledged {formatHalifax(wwrei.createdAt)}</p>
            <p className="mt-2 text-sm leading-relaxed text-muted">{wwrei.textShown}</p>
          </>
        ) : (
          <p className="mt-2 text-sm text-muted">
            No WWREI acknowledgment is on file yet. Gondova requires this disclosure before a showing request or buyer registration.
          </p>
        )}
      </Panel>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <Panel>
          <h2 className="font-serif text-2xl text-forest-950">Implied inquiry consent</h2>
          <p className="mt-2 text-sm text-forest-900">Status: {status.impliedInquiry}</p>
          {status.impliedExpiresAt ? (
            <p className="mt-1 text-sm text-muted">Expires {formatHalifax(status.impliedExpiresAt)}</p>
          ) : (
            <p className="mt-1 text-sm text-muted">Request a showing to record a six-month inquiry window.</p>
          )}
        </Panel>
        <Panel>
          <h2 className="font-serif text-2xl text-forest-950">Express alerts and marketing</h2>
          <p className="mt-2 text-sm text-forest-900">Status: {status.expressAlerts}</p>
          <p className="mt-1 text-sm text-muted">Quiet hours for commercial SMS: 9:00 pm to 8:00 am America/Halifax.</p>
        </Panel>
      </div>

      <Panel className="mt-6">
        <h2 className="font-serif text-2xl text-forest-950">Sender identification</h2>
        <p className="mt-3 whitespace-pre-wrap text-sm text-forest-900">{senderIdentification()}</p>
        <p className="mt-3 break-all text-sm">
          One-click unsubscribe:{" "}
          <Link className="font-semibold underline-offset-4 hover:underline" href={`/unsubscribe/${user.unsubscribeToken}`}>
            /unsubscribe/{user.unsubscribeToken}
          </Link>
        </p>
      </Panel>

      {status.expressAlerts !== "active" ? (
        <Panel className="mt-6">
          <h2 className="font-serif text-2xl text-forest-950">Opt in</h2>
          <form action={grantExpressAlertConsent} className="mt-4 space-y-3">
            <label className="flex items-start gap-2 text-sm leading-relaxed text-forest-900">
              <input className="mt-1" type="checkbox" name="expressConsent" />
              <span>{EXPRESS_ALERT_CONSENT_TEXT}</span>
            </label>
            <button className={btnPrimary} type="submit">
              Record express consent
            </button>
          </form>
        </Panel>
      ) : (
        <form action={unsubscribeCommercial} className="mt-6">
          <button className={btnDanger} type="submit">
            Unsubscribe from commercial messages
          </button>
        </form>
      )}

      <section className="mt-10">
        <h2 className="font-serif text-3xl text-forest-950">Consent history</h2>
        <ul className="mt-4 space-y-3">
          {user.consents.map((consent) => (
            <li key={consent.id} className="rounded-2xl border border-forest-900/10 bg-white px-4 py-3 text-sm">
              <p className="font-semibold text-forest-950">
                {[consent.kind, consent.consentType, consent.purpose]
                  .map(humanizeToken)
                  .filter((label, index, labels) => labels.indexOf(label) === index)
                  .join(" · ")}
              </p>
              <p className="mt-1 text-muted">
                {formatHalifax(consent.createdAt)}
                {consent.expiresAt ? ` · expires ${formatHalifax(consent.expiresAt)}` : ""}
                {consent.withdrawnAt ? ` · withdrawn ${formatHalifax(consent.withdrawnAt)}` : ""}
              </p>
              <p className="mt-2 text-forest-900">{consent.textShown}</p>
            </li>
          ))}
        </ul>
      </section>
    </Container>
  );
}

function humanizeToken(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
