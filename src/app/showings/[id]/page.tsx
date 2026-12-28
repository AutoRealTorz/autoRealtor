import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { login } from "@/app/actions/auth";
import {
  acceptRequest,
  cancelShowing,
  completeShowing,
  confirmShowing,
  declineRequest,
  markBookedInShowingTime,
  simulateOfferTimeout,
} from "@/app/actions/showings";
import { CopyButton } from "@/components/copy-button";
import { WhenFields } from "@/components/when-fields";
import { formatClock, halifaxDateInputValue, zonedParts } from "@/lib/time";
import { Flash } from "@/components/flash";
import { StatusPill } from "@/components/status-pill";
import { Container, Panel, btnDanger, btnGhost, btnPrimary, inputClass } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { SAMPLE_LISTING_BANNER } from "@/lib/copy";
import { prisma } from "@/lib/db";
import { ATTEMPT_LABEL, ROLES, SHOWING_LABEL, SHOWING_STATUS, isClaimedShowing, queryValue } from "@/lib/domain";
import { formatShowingTimeCopy } from "@/lib/showingtime";
import { formatRemaining, remainingOfferMs } from "@/lib/timeouts";
import { formatCad } from "@/lib/format";
import { isDemoModeEnabled } from "@/lib/demo-mode";
import { shouldDisplayRealtor } from "@/lib/fictional-agents";
import { publicLicenceLabel } from "@/lib/licence";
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
  if (!session) redirect(`/login?next=${encodeURIComponent(`/showings/${id}`)}`);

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
    <Container className="overflow-x-hidden py-8 lg:py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">{showing.neighbourhood}</p>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="max-w-3xl font-serif text-[2rem] leading-[1.12] tracking-tight text-forest-950 sm:text-5xl">{showing.addressLabel}</h1>
        <StatusPill status={showing.status} label={SHOWING_LABEL[showing.status] ?? showing.status} />
      </div>
      <p className="mt-4 text-lg text-forest-900">{formatHalifax(showing.startsAt)} · {showing.durationMinutes} minutes</p>
      <p className="mt-1 text-sm text-muted">Asking price used for the file: {formatCad(showing.price)} · {showing.city}</p>
      {showing.listing ? (
        <p className="mt-4 max-w-3xl rounded-2xl bg-gold-200/80 px-4 py-3 text-sm text-forest-950">{SAMPLE_LISTING_BANNER}</p>
      ) : (
        <p className="mt-4 max-w-3xl rounded-2xl bg-gold-200/80 px-4 py-3 text-sm text-forest-950">
          Pasted by the buyer for this demo. Not a live listing-board record.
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
            <p className="mt-4 text-sm text-muted">No agents were ranked for this visit.</p>
          ) : (
            <ol className="mt-4 space-y-3">
              {showing.attempts.filter((attempt) => shouldDisplayRealtor(attempt.realtor.user.email)).map((attempt) => (
                <li key={attempt.id} className="flex flex-col gap-3 rounded-2xl border border-forest-900/10 px-4 py-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="font-semibold text-forest-950">
                      {attempt.rank}. {attempt.realtor.user.name}
                    </p>
                    <p className="break-words text-sm text-muted">
                      {attempt.realtor.brokerage}
                      {isDemoModeEnabled() ? ` · ${attempt.realtor.rating.toFixed(1)}` : ""}
                      {publicLicenceLabel({
                        storedLicence: attempt.realtor.licenceNumber,
                        demoMode: isDemoModeEnabled(),
                      })
                        ? ` · licence ${publicLicenceLabel({
                            storedLicence: attempt.realtor.licenceNumber,
                            demoMode: isDemoModeEnabled(),
                          })}`
                        : ""}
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
          {showing.status === SHOWING_STATUS.MATCHED ? (
            <Panel>
              <h2 className="font-serif text-2xl text-forest-950">Offer window</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                The offered agent has a limited window to claim this showing. If it expires, the visit moves to the next matched agent, then to the broker fallback queue.
              </p>
              {showing.offerExpiresAt ? (
                <p className="mt-2 text-sm text-forest-800">
                  Time left: {formatRemaining(remainingOfferMs(showing.offerExpiresAt))} · expires {formatHalifax(showing.offerExpiresAt)}
                </p>
              ) : null}
              <form action={simulateOfferTimeout} className="mt-4">
                <input type="hidden" name="showingId" value={showing.id} />
                <button className={btnGhost} type="submit">
                  Simulate timeout / escalate
                </button>
              </form>
            </Panel>
          ) : null}

          {isAssigned && isClaimedShowing(showing.status) ? (
            <Panel>
              <h2 className="font-serif text-2xl text-forest-950">ShowingTime booking helper</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Copy the structured details into ShowingTime. Gondova does not submit ShowingTime appointments.
              </p>
              <pre className="mt-3 max-w-full overflow-x-auto whitespace-pre-wrap break-words rounded-2xl bg-cream px-3 py-3 text-xs text-forest-950">
                {formatShowingTimeCopy({
                  mlsNumber: showing.listing?.fakeMlsNumber ?? "Pasted / not on file",
                  address: showing.addressLabel,
                  buyerWindow: formatHalifax(showing.startsAt),
                  brokerage: showing.realtor?.brokerage ?? "Keller Williams Select Realty",
                  realtorName: showing.realtor?.user.name ?? session.name,
                  buyerName: showing.buyer.name,
                })}
              </pre>
              <div className="mt-3 grid gap-2 sm:flex sm:flex-wrap">
                <CopyButton
                  text={formatShowingTimeCopy({
                    mlsNumber: showing.listing?.fakeMlsNumber ?? "Pasted / not on file",
                    address: showing.addressLabel,
                    buyerWindow: formatHalifax(showing.startsAt),
                    brokerage: showing.realtor?.brokerage ?? "Keller Williams Select Realty",
                    realtorName: showing.realtor?.user.name ?? session.name,
                    buyerName: showing.buyer.name,
                  })}
                />
                <a className={`${btnGhost} w-full sm:w-auto`} href={`/showings/${showing.id}/calendar`}>
                  Download .ics
                </a>
              </div>
              {showing.status === SHOWING_STATUS.CLAIMED || showing.status === SHOWING_STATUS.ACCEPTED ? (
                <form action={markBookedInShowingTime} className="mt-4">
                  <input type="hidden" name="showingId" value={showing.id} />
                <button className={`${btnPrimary} w-full sm:w-auto`} type="submit">
                  Mark booked in ShowingTime
                </button>
                </form>
              ) : (
                <p className="mt-3 text-sm text-forest-800">Status: {SHOWING_LABEL[showing.status] ?? showing.status}</p>
              )}
            </Panel>
          ) : null}

          {isBuyer && isClaimedShowing(showing.status) ? (
            <Panel>
              <h2 className="font-serif text-2xl text-forest-950">Calendar</h2>
              <p className="mt-2 text-sm text-muted">Download a calendar invite for this showing.</p>
              <a className={`${btnGhost} mt-4`} href={`/showings/${showing.id}/calendar`}>
                Download .ics
              </a>
            </Panel>
          ) : null}

          {isAssigned && isClaimedShowing(showing.status) ? (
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
                Claiming opens the buyer checklist. Declining offers the visit to the next agent in line.
              </p>
              <form action={acceptRequest} className="mt-4">
                <input type="hidden" name="showingId" value={showing.id} />
                <button className={`${btnPrimary} w-full`} type="submit">
                  Claim showing
                </button>
              </form>
              <form action={declineRequest} className="mt-4 space-y-3">
                <input type="hidden" name="showingId" value={showing.id} />
                <label className="block text-sm">
                  <span className="mb-1.5 block font-medium text-forest-900">Note if you decline</span>
                  <input className={inputClass} name="reason" placeholder="Optional" />
                </label>
                <button className={`${btnDanger} w-full`} type="submit">
                  Decline and pass it on
                </button>
              </form>
            </Panel>
          ) : null}

          {isBuyer && showing.status === SHOWING_STATUS.MATCHED && demoRealtor && isDemoModeEnabled() ? (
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
              <button className={`${btnDanger} w-full sm:w-auto`} type="submit">
                Cancel this showing
              </button>
            </form>
          ) : null}

          {isBuyer && isClaimedShowing(showing.status) ? (
            <form action={completeShowing}>
              <input type="hidden" name="showingId" value={showing.id} />
              <button className={`${btnGhost} w-full sm:w-auto`} type="submit">
                Mark the visit complete
              </button>
            </form>
          ) : null}

          {showing.status === SHOWING_STATUS.UNMATCHED || showing.status === SHOWING_STATUS.FALLBACK ? (
            <p className="text-sm leading-relaxed text-forest-900">
              This request is with the brokerage fallback queue or has no matched agent. Try another time, or wait for broker assignment.{" "}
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
    return <p className="text-sm text-muted">The checklist opens when an agent accepts.</p>;
  }
  return null;
}
