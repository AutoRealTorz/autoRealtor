import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Container, EmptyState, PageIntro, Panel, btnGhost, btnPrimary } from "@/components/ui";
import { StatusPill } from "@/components/status-pill";
import { PaginationLinks } from "@/components/pagination-links";
import { getSession } from "@/lib/auth";
import { estimateCashback } from "@/lib/cashback";
import { prisma } from "@/lib/db";
import { MILESTONE_LABEL, ROLES, SHOWING_LABEL, homeForRole, queryValue } from "@/lib/domain";
import { parsePageParams } from "@/lib/pagination";
import { formatCad } from "@/lib/format";
import { formatHalifax } from "@/lib/time";

export const metadata: Metadata = { title: "My file" };

export default async function BuyerPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (!session) redirect("/login?next=/buyer");
  if (session.role !== ROLES.BUYER) redirect(homeForRole(session.role));
  const query = await searchParams;
  const requested = queryValue(query.requested) === "1";
  const verified = queryValue(query.verified) === "1";
  const page = parsePageParams(query);

  const [showings, showingTotal, journeys, journeyTotal, favorites, unread, wwrei] = await Promise.all([
    prisma.showing.findMany({
      where: { buyerId: session.userId },
      orderBy: { startsAt: "desc" },
      include: { realtor: { include: { user: true } } },
      skip: page.skip,
      take: page.take,
    }),
    prisma.showing.count({ where: { buyerId: session.userId } }),
    prisma.purchaseJourney.findMany({
      where: { buyerId: session.userId },
      orderBy: { createdAt: "desc" },
      include: { tasks: true, showing: true },
      skip: page.skip,
      take: page.take,
    }),
    prisma.purchaseJourney.count({ where: { buyerId: session.userId } }),
    prisma.favorite.count({ where: { userId: session.userId } }),
    prisma.message.count({ where: { userId: session.userId, channel: "IN_APP", readAt: null } }),
    prisma.consentRecord.findFirst({
      where: { userId: session.userId, kind: "WWREI", withdrawnAt: null },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const now = new Date();

  return (
    <Container className="py-8 lg:py-12">
      <PageIntro
        eyebrow="Buyer"
        title={`Hello, ${session.name.split(" ")[0]}.`}
        lede="Showings you have requested, saved homes, messages, and the purchase files that open once an agent accepts."
      />
      {verified ? (
        <p className="mt-6 rounded-2xl border border-forest-600/30 bg-forest-100 px-4 py-3 text-sm text-forest-950">
          Your email is verified. You can request showings, save homes, and track your file from here.
        </p>
      ) : null}
      <p className="mt-6 text-sm text-forest-800">
        {wwrei
          ? `Working With the Real Estate Industry acknowledged ${formatHalifax(wwrei.createdAt)}.`
          : "Working With the Real Estate Industry has not been acknowledged yet. A showing request will ask for it."}{" "}
        <Link className="underline-offset-4 hover:underline" href="/buyer/consent">
          Consent history
        </Link>
      </p>
      {requested ? (
        <p className="mt-6 rounded-2xl border border-forest-600/30 bg-forest-100 px-4 py-3 text-sm text-forest-950">
          Your showing request is in. A confirmation is in your message log, and a licensed agent can accept it from the dispatch board.
        </p>
      ) : null}
      <div className="mt-8 flex flex-wrap gap-2">
        <Link className={btnPrimary} href="/listings">
          Search homes
        </Link>
        <Link className={btnGhost} href="/buyer/saved">
          Saved homes ({favorites})
        </Link>
        <Link className={btnGhost} href="/buyer/searches">
          Saved searches
        </Link>
        <Link className={btnGhost} href="/buyer/consent">
          Consent centre
        </Link>
        <Link className={btnGhost} href="/buyer/messages">
          Messages{unread ? ` (${unread})` : ""}
        </Link>
        <Link className={btnGhost} href="/listings/paste">
          Paste an address
        </Link>
      </div>
      {journeys[0] ? (
        <p className="mt-6 text-sm text-forest-800">
          Latest cashback estimate {formatCad(estimateCashback(journeys[0].price, journeys[0].commissionRatePercent).cashback)} ·{" "}
          {MILESTONE_LABEL[journeys[0].milestone] ?? journeys[0].milestone}. Estimate only. Verify the actual buy-side
          commission and rebate amount with a licensed real estate agent.
        </p>
      ) : showings[0] ? (
        <p className="mt-6 text-sm text-forest-800">
          Cashback estimate on your latest request: {formatCad(estimateCashback(showings[0].price).cashback)}. Estimate
          only. Verify the actual buy-side commission and rebate amount with a licensed real estate agent.{" "}
          <Link className="underline-offset-4 hover:underline" href="/cashback/terms">
            Terms
          </Link>
        </p>
      ) : null}

      <section className="mt-10">
        <h2 className="font-serif text-3xl text-forest-950">Showings</h2>
        <div className="mt-4 grid gap-4">
          {showings.length === 0 ? (
            <EmptyState
              title="No showings yet"
              body="Search a sample home and request a one-hour visit. The matched agent can accept from dispatch."
              action={
                <Link className={btnPrimary} href="/listings">
                  Search homes
                </Link>
              }
            />
          ) : null}
          {showings.map((showing) => (
            <Panel key={showing.id} className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="font-semibold text-forest-950">{showing.addressLabel}</p>
                <p className="mt-1 text-sm text-muted">{formatHalifax(showing.startsAt)}</p>
                <p className="mt-1 text-sm text-forest-800">
                  {showing.realtor ? `Matched with ${showing.realtor.user.name}` : "No agent assigned"}
                  {showing.startsAt < now ? " · earlier" : ""}
                </p>
              </div>
              <div className="flex flex-col items-start gap-3 sm:items-end">
                <StatusPill status={showing.status} label={SHOWING_LABEL[showing.status] ?? showing.status} />
                <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-forest-800 underline-offset-4 hover:underline" href={`/showings/${showing.id}`}>
                  Open showing
                </Link>
              </div>
            </Panel>
          ))}
        </div>
        <PaginationLinks page={page.page} pageSize={page.pageSize} total={showingTotal} path="/buyer" />
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-3xl text-forest-950">Purchase files</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {journeys.length === 0 ? (
            <EmptyState
              title="No purchase file yet"
              body="A checklist appears after an agent accepts a showing."
              action={
                <Link className={btnPrimary} href="/listings">
                  Search homes
                </Link>
              }
            />
          ) : null}
          {journeys.map((journey) => {
            const done = journey.tasks.filter((task) => task.status === "DONE").length;
            return (
              <Panel key={journey.id}>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-700">{journey.neighbourhood}</p>
                <h3 className="mt-2 font-serif text-2xl text-forest-950">{journey.addressLabel}</h3>
                <p className="mt-2 text-sm text-muted">
                  {journey.showing ? formatHalifax(journey.showing.startsAt) : "No showing time"} · {done} of{" "}
                  {journey.tasks.length} steps done · {MILESTONE_LABEL[journey.milestone] ?? journey.milestone} · estimate
                  price {formatCad(journey.price)}
                </p>
                <Link
                  className="mt-4 inline-flex text-sm font-semibold text-forest-800 underline-offset-4 hover:underline"
                  href={`/buyer/journeys/${journey.id}`}
                >
                  Open checklist
                </Link>
              </Panel>
            );
          })}
        </div>
        <PaginationLinks page={page.page} pageSize={page.pageSize} total={journeyTotal} path="/buyer" />
      </section>
    </Container>
  );
}
