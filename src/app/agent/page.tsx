import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { claimUnmatched } from "@/app/actions/showings";
import { markCashbackPaid, updateJourneyMilestone } from "@/app/actions/journey";
import { openTransactionFile } from "@/app/actions/transactions";
import { Flash } from "@/components/flash";
import { StatusPill } from "@/components/status-pill";
import { Container, EmptyState, PageIntro, Panel, btnGhost, btnPrimary } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { JOURNEY_MILESTONES, MILESTONE_LABEL, ROLES, SHOWING_LABEL, SHOWING_STATUS, homeForRole, queryValue } from "@/lib/domain";
import { weekdayLabel } from "@/lib/format";
import { unclaimedBuyerLabel } from "@/lib/privacy";
import { parsePageParams } from "@/lib/pagination";
import { PaginationLinks } from "@/components/pagination-links";
import { formatClock, formatHalifax } from "@/lib/time";
import { isDemoModeEnabled } from "@/lib/demo-mode";
import { publicLicenceLabel } from "@/lib/licence";

export const metadata: Metadata = { title: "Dispatch" };

export default async function RealtorPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (!session) redirect("/login?next=/agent");
  if (session.role !== ROLES.REALTOR) redirect(homeForRole(session.role));
  const query = await searchParams;
  const error = queryValue(query.error);
  const page = parsePageParams(query);

  const profile = await prisma.realtorProfile.findUnique({
    where: { userId: session.userId },
    include: {
      areas: { orderBy: { neighbourhood: "asc" } },
      windows: { orderBy: { dayOfWeek: "asc" } },
    },
  });
  if (!profile) {
    return (
      <Container className="py-12">
        <PageIntro title="No agent profile is attached to this account." />
      </Container>
    );
  }

  const areaNames = profile.areas.map((area) => area.neighbourhood);
  const now = new Date();
  const claimedStatuses = [
    SHOWING_STATUS.ACCEPTED,
    SHOWING_STATUS.CLAIMED,
    SHOWING_STATUS.BOOKED_IN_SHOWINGTIME,
    SHOWING_STATUS.CONFIRMED,
  ];
  const [unmatched, unmatchedTotal, waiting, accepted, earlier, earlierTotal, journeys, journeyTotal] = await Promise.all([
    prisma.showing.findMany({
      where: { status: { in: [SHOWING_STATUS.UNMATCHED, SHOWING_STATUS.FALLBACK] }, neighbourhood: { in: areaNames } },
      include: { buyer: true },
      orderBy: { createdAt: "desc" },
      take: page.take,
    }),
    prisma.showing.count({
      where: { status: { in: [SHOWING_STATUS.UNMATCHED, SHOWING_STATUS.FALLBACK] }, neighbourhood: { in: areaNames } },
    }),
    prisma.showing.findMany({
      where: { realtorId: profile.id, status: SHOWING_STATUS.MATCHED },
      include: { buyer: true },
      orderBy: { startsAt: "asc" },
      take: page.take,
    }),
    prisma.showing.findMany({
      where: { realtorId: profile.id, status: { in: claimedStatuses }, startsAt: { gte: now } },
      include: { buyer: true },
      orderBy: { startsAt: "asc" },
      take: page.take,
    }),
    prisma.showing.findMany({
      where: {
        realtorId: profile.id,
        OR: [
          { status: { notIn: [SHOWING_STATUS.MATCHED, ...claimedStatuses] } },
          { status: { in: claimedStatuses }, startsAt: { lt: now } },
        ],
      },
      include: { buyer: true },
      orderBy: { startsAt: "desc" },
      skip: page.skip,
      take: page.take,
    }),
    prisma.showing.count({
      where: {
        realtorId: profile.id,
        OR: [
          { status: { notIn: [SHOWING_STATUS.MATCHED, ...claimedStatuses] } },
          { status: { in: claimedStatuses }, startsAt: { lt: now } },
        ],
      },
    }),
    prisma.purchaseJourney.findMany({
      where: { realtorId: profile.id },
      orderBy: { createdAt: "desc" },
      include: { buyer: true, showing: true, transaction: true },
      skip: page.skip,
      take: page.take,
    }),
    prisma.purchaseJourney.count({ where: { realtorId: profile.id } }),
  ]);

  return (
    <Container className="py-8 lg:py-12">
      <PageIntro
        eyebrow={profile.brokerage}
        title={`${session.name} · dispatch`}
        lede="Incoming requests in your areas, visits you have claimed, and buyer files from showing through cashback payout."
      />
      <Flash message={error} />
      <p className="mt-4 text-sm text-forest-800">
        {publicLicenceLabel({ storedLicence: profile.licenceNumber, demoMode: isDemoModeEnabled() })
          ? `Licence ${publicLicenceLabel({ storedLicence: profile.licenceNumber, demoMode: isDemoModeEnabled() })} · `
          : ""}
        {isDemoModeEnabled()
          ? `${profile.rating.toFixed(1)} from ${profile.reviewCount} sample reviews · `
          : ""}
        {profile.active ? "Accepting requests" : "Paused"}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {profile.areas.map((area) => (
          <span key={area.id} className="rounded-full bg-forest-100 px-3 py-1 text-sm text-forest-900">
            {area.neighbourhood}
          </span>
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-2 text-sm text-muted">
        {profile.windows.length === 0 ? <li>No weekly hours set.</li> : null}
        {profile.windows.map((window) => (
          <li key={window.id} className="rounded-full bg-white px-3 py-1 ring-1 ring-forest-900/10">
            {weekdayLabel(window.dayOfWeek)} {formatClock(window.startMinutes)}–{formatClock(window.endMinutes)}
          </li>
        ))}
      </ul>
      <Link className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-forest-800 underline-offset-4 hover:underline" href="/agent/profile">
        Edit areas and hours
      </Link>

      <section className="mt-10">
        <h2 className="font-serif text-3xl text-forest-950">Offered to you</h2>
        <div className="mt-4 grid gap-4">
          {waiting.length === 0 ? <EmptyState title="No requests waiting" body="New offers in your areas will land here." /> : null}
          {waiting.map((showing) => (
            <ShowingRow key={showing.id} showing={showing} />
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-3xl text-forest-950">Unmatched and fallback in your areas</h2>
        <div className="mt-4 grid gap-4">
          {unmatched.length === 0 ? <EmptyState title="No unmatched requests" body="Fallback visits in your neighbourhoods will appear here." /> : null}
          {unmatchedTotal > unmatched.length ? (
            <p className="text-sm text-muted">Showing {unmatched.length} of {unmatchedTotal} unmatched requests.</p>
          ) : null}
          {unmatched.map((showing) => (
            <Panel key={showing.id} className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="font-semibold text-forest-950">{showing.addressLabel}</p>
                <p className="mt-1 text-sm text-muted">
                  {formatHalifax(showing.startsAt)} · {unclaimedBuyerLabel(showing.neighbourhood)}
                </p>
              </div>
              <form action={claimUnmatched} className="w-full sm:w-auto">
                <input type="hidden" name="showingId" value={showing.id} />
                <button className={`${btnPrimary} w-full sm:w-auto`} type="submit">
                  Claim showing
                </button>
              </form>
            </Panel>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-3xl text-forest-950">Accepted and confirmed</h2>
        <div className="mt-4 grid gap-4">
          {accepted.length === 0 ? <EmptyState title="No accepted visits yet" body="Claimed and confirmed showings will show in this list." /> : null}
          {accepted.map((showing) => (
            <ShowingRow key={showing.id} showing={showing} />
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-3xl text-forest-950">Buyer journeys</h2>
        <div className="mt-4 grid gap-4">
          {journeys.length === 0 ? <EmptyState title="No buyer files yet" body="A file opens when you accept a showing." /> : null}
          {journeys.map((journey) => (
            <Panel key={journey.id}>
              <p className="font-semibold text-forest-950">{journey.addressLabel}</p>
              <p className="mt-1 text-sm text-muted">
                {journey.buyer.name} · {MILESTONE_LABEL[journey.milestone] ?? journey.milestone} · cashback {journey.cashbackStatus.toLowerCase()}
              </p>
              <form action={updateJourneyMilestone} className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                <input type="hidden" name="journeyId" value={journey.id} />
                <select className="min-h-11 w-full rounded-xl border border-forest-900/15 px-3 py-2 text-sm sm:w-auto" name="milestone" defaultValue={journey.milestone}>
                  {JOURNEY_MILESTONES.map((milestone) => (
                    <option key={milestone} value={milestone}>
                      {MILESTONE_LABEL[milestone]}
                    </option>
                  ))}
                </select>
                <button className={`${btnGhost} w-full sm:w-auto`} type="submit">
                  Update milestone
                </button>
              </form>
              <form action={openTransactionFile} className="mt-3">
                <input type="hidden" name="journeyId" value={journey.id} />
                <button className={`${btnGhost} w-full sm:w-auto`} type="submit">
                  Open transaction file
                </button>
              </form>
              {journey.cashbackStatus === "APPROVED" ? (
                <form action={markCashbackPaid} className="mt-3">
                  <input type="hidden" name="journeyId" value={journey.id} />
                  <button className={btnPrimary} type="submit">
                    Record brokerage cashback payout
                  </button>
                </form>
              ) : null}
            </Panel>
          ))}
        </div>
        <PaginationLinks page={page.page} pageSize={page.pageSize} total={journeyTotal} path="/agent" />
      </section>

      {earlier.length > 0 ? (
        <section className="mt-10">
          <h2 className="font-serif text-3xl text-forest-950">Earlier</h2>
          <div className="mt-4 grid gap-4">
            {earlier.map((showing) => (
              <ShowingRow key={showing.id} showing={showing} />
            ))}
          </div>
          <PaginationLinks page={page.page} pageSize={page.pageSize} total={earlierTotal} path="/agent" />
        </section>
      ) : null}
    </Container>
  );
}

function ShowingRow({
  showing,
}: {
  showing: {
    id: string;
    addressLabel: string;
    startsAt: Date;
    status: string;
    buyer: { name: string };
  };
}) {
  return (
    <Panel className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <p className="font-semibold text-forest-950">{showing.addressLabel}</p>
        <p className="mt-1 text-sm text-muted">
          {formatHalifax(showing.startsAt)} · {showing.buyer.name}
        </p>
      </div>
      <div className="flex flex-col items-start gap-3 sm:items-end">
        <StatusPill status={showing.status} label={SHOWING_LABEL[showing.status] ?? showing.status} />
        <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-forest-800 underline-offset-4 hover:underline" href={`/showings/${showing.id}`}>
          Open showing
        </Link>
      </div>
    </Panel>
  );
}
