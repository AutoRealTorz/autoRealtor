import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { login } from "@/app/actions/auth";
import { acceptRequest, cancelShowing, completeShowing, confirmShowing, declineRequest } from "@/app/actions/showings";
import { WhenFields } from "@/components/when-fields";
import { formatClock, halifaxDateInputValue, zonedParts } from "@/lib/time";
import { Flash } from "@/components/flash";
import { StatusPill } from "@/components/status-pill";
import { Container, Panel, btnDanger, btnGhost, btnPrimary, inputClass } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { SAMPLE_LISTING_BANNER } from "@/lib/copy";
import { prisma } from "@/lib/db";
import { ATTEMPT_LABEL, ROLES, SHOWING_LABEL, SHOWING_STATUS, queryValue } from "@/lib/domain";
import { formatCad } from "@/lib/format";
import { DEMO_EMAIL_SUFFIX, DEMO_PASSWORD } from "@/lib/sample-data";
import { formatHalifax } from "@/lib/time";

export const metadata: Metadata = { title: "Showing" };

export default async function ShowingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  const { id } = await params;
  if (!session) redirect(`/login?next=/showings/${id}`);

  const showing = await prisma.showing.findUnique({
    where: { id },
    include: {
      buyer: true,
      listing: true,
      journey: true,
      realtor: { include: { user: true } },
      attempts: {
        orderBy: { rank: "asc" },
        include: { realtor: { include: { user: true } } },
      },
    },
  });
  if (!showing) notFound();

  const profile =
    session.role === ROLES.REALTOR
      ? await prisma.realtorProfile.findUnique({ where: { userId: session.userId } })
      : null;
  const isBuyer = showing.buyerId === session.userId;
  const isAssigned = profile?.id === showing.realtorId;
  const isAdmin = session.role === ROLES.ADMIN;
  if (!isBuyer && !isAssigned && !isAdmin) notFound();

  const error = queryValue((await searchParams).error);
  const demoRealtor = showing.realtor?.user.email.endsWith(DEMO_EMAIL_SUFFIX) ? showing.realtor : null;

  return (
    <Container className="py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">{showing.neighbourhood}</p>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <h1 className="max-w-3xl font-serif text-4xl tracking-tight text-forest-950 sm:text-5xl">{showing.addressLabel}</h1>
        <StatusPill status={showing.status} label={SHOWING_LABEL[showing.status] ?? showing.status} />
      </div>
      <p className="mt-4 text-lg text-forest-900">{formatHalifax(showing.startsAt)} · {showing.durationMinutes} minutes</p>
      <p className="mt-1 text-sm text-muted">Asking price used for the file: {formatCad(showing.price)} · {showing.city}</p>
      {showing.listing ? (
        <p className="mt-4 max-w-3xl rounded-2xl bg-gold-200/80 px-4 py-3 text-sm text-forest-950">{SAMPLE_LISTING_BANNER}</p>
      ) : (
        <p className="mt-4 max-w-3xl rounded-2xl bg-gold-200/80 px-4 py-3 text-sm text-forest-950">
          Pasted by the buyer for this demo. Not an MLS listing.
        </p>
      )}
      {showing.pastedNotes ? <p className="mt-3 max-w-3xl text-sm text-forest-900">{showing.pastedNotes}</p> : null}
      <div className="mt-4">
        <Flash message={error} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Panel>
          <h2 className="font-serif text-3xl text-forest-950">Dispatch</h2>
          {showing.matchNote ? <p className="mt-3 text-sm leading-relaxed text-forest-900">{showing.matchNote}</p> : null}
          <p className="mt-3 text-sm text-muted">Buyer: {showing.buyer.name}</p>
          {showing.attempts.length === 0 ? (
            <p className="mt-4 text-sm text-muted">No realtors were ranked for this visit.</p>
          ) : (
            <ol className="mt-4 space-y-3">
              {showing.attempts.map((attempt) => (
                <li key={attempt.id} className="flex items-start justify-between gap-3 rounded-2xl border border-forest-900/10 px-4 py-3">
                  <div>
                    <p className="font-semibold text-forest-950">
                      {attempt.rank}. {attempt.realtor.user.name}
                    </p>
                    <p className="text-sm text-muted">
                      {attempt.realtor.brokerage} · {attempt.realtor.rating.toFixed(1)} · sample licence{" "}
                      {attempt.realtor.licenceNumber}
                    </p>
                    {attempt.note ? <p className="mt-1 text-sm text-forest-800">{attempt.note}</p> : null}
                  </div>
                  <StatusPill status={attempt.outcome} label={ATTEMPT_LABEL[attempt.outcome] ?? attempt.outcome} />
                </li>
              ))}
            </ol>
          )}
        </Panel>

        <div className="space-y-4">
          {isAssigned && (showing.status === SHOWING_STATUS.ACCEPTED || showing.status === SHOWING_STATUS.CONFIRMED) ? (
            <Panel>
              <h2 className="font-serif text-2xl text-forest-950">Confirm the time</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                After you book with the listing brokerage, confirm the time here. The buyer gets an automated reply.
              </p>
              {showing.status === SHOWING_STATUS.CONFIRMED ? (
                <p className="mt-3 text-sm text-forest-800">This time is confirmed. You can still change it below.</p>
              ) : null}
              <form action={confirmShowing} className="mt-4 space-y-4">
                <input type="hidden" name="showingId" value={showing.id} />
                <WhenFields
                  date={halifaxDateInputValue(showing.startsAt)}
                  time={formatClock(zonedParts(showing.startsAt).minutes)}
                  minDate={halifaxDateInputValue(new Date())}
                />
                <button className={btnPrimary} type="submit">
                  Confirm showing time
                </button>
              </form>
            </Panel>
          ) : null}

          {isAssigned && showing.status === SHOWING_STATUS.MATCHED ? (
            <Panel>
              <h2 className="font-serif text-2xl text-forest-950">Your response</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Accepting opens the buyer checklist. Declining offers the visit to the next realtor in line.
              </p>
              <form action={acceptRequest} className="mt-4">
                <input type="hidden" name="showingId" value={showing.id} />
                <button className={btnPrimary} type="submit">
                  Accept showing
                </button>
              </form>
              <form action={declineRequest} className="mt-4 space-y-3">
                <input type="hidden" name="showingId" value={showing.id} />
                <label className="block text-sm">
                  <span className="mb-1.5 block font-medium text-forest-900">Note if you decline</span>
                  <input className={inputClass} name="reason" placeholder="Optional" />
                </label>
                <button className={btnDanger} type="submit">
                  Decline and pass it on
                </button>
              </form>
            </Panel>
          ) : null}

          {isBuyer && showing.status === SHOWING_STATUS.MATCHED && demoRealtor ? (
            <Panel>
              <h2 className="font-serif text-2xl text-forest-950">Demo shortcut</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Sign in as {demoRealtor.user.name} to accept or decline. This uses the public demo password.
              </p>
              <form action={login} className="mt-4">
                <input type="hidden" name="email" value={demoRealtor.user.email} />
                <input type="hidden" name="password" value={DEMO_PASSWORD} />
                <input type="hidden" name="next" value={`/showings/${showing.id}`} />
                <button className={btnGhost} type="submit">
                  Continue as {demoRealtor.user.name}
                </button>
              </form>
            </Panel>
          ) : null}

          {isBuyer && journeyLink(showing.journey?.id, showing.status)}

          {isBuyer && showing.status !== SHOWING_STATUS.CANCELLED && showing.status !== SHOWING_STATUS.COMPLETED ? (
            <form action={cancelShowing}>
              <input type="hidden" name="showingId" value={showing.id} />
              <button className={btnDanger} type="submit">
                Cancel this showing
              </button>
            </form>
          ) : null}

          {isBuyer && (showing.status === SHOWING_STATUS.ACCEPTED || showing.status === SHOWING_STATUS.CONFIRMED) ? (
            <form action={completeShowing}>
              <input type="hidden" name="showingId" value={showing.id} />
              <button className={btnGhost} type="submit">
                Mark the visit complete
              </button>
            </form>
          ) : null}

          {showing.status === SHOWING_STATUS.UNMATCHED ? (
            <p className="text-sm leading-relaxed text-forest-900">
              Try another time, or a neighbourhood one of the sample realtors covers.{" "}
              <Link className="font-semibold underline-offset-4 hover:underline" href="/listings">
                Back to the board
              </Link>
            </p>
          ) : null}
        </div>
      </div>
    </Container>
  );
}

function journeyLink(journeyId: string | undefined, status: string) {
  if (journeyId) {
    return (
      <Panel>
        <h2 className="font-serif text-2xl text-forest-950">Purchase file</h2>
        <p className="mt-2 text-sm text-muted">Checklist, services, and the cashback estimate live on the purchase file.</p>
        <Link className={`${btnPrimary} mt-4`} href={`/buyer/journeys/${journeyId}`}>
          Open the checklist
        </Link>
      </Panel>
    );
  }
  if (status === SHOWING_STATUS.MATCHED || status === SHOWING_STATUS.REQUESTED) {
    return <p className="text-sm text-muted">The checklist opens when a realtor accepts.</p>;
  }
  return null;
}
