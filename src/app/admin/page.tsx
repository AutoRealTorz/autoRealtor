import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { assignFallbackShowing, runExpiredOffers } from "@/app/actions/showings";
import { updateOfferTimeout } from "@/app/actions/settings";
import { Flash } from "@/components/flash";
import { StatusPill } from "@/components/status-pill";
import { Container, EmptyState, PageIntro, Panel, btnGhost, btnPrimary, inputClass } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ROLES, SERVICE_LABEL, SHOWING_LABEL, SHOWING_STATUS, homeForRole, queryValue } from "@/lib/domain";
import { parsePageParams } from "@/lib/pagination";
import { PaginationLinks } from "@/components/pagination-links";
import { getOfferTimeoutMinutes } from "@/lib/settings";
import { fictionalAgentWhere } from "@/lib/fictional-agents";
import { formatHalifax } from "@/lib/time";

export const metadata: Metadata = { title: "All bookings" };

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (!session) redirect("/login?next=/admin");
  if (session.role !== ROLES.ADMIN) redirect(homeForRole(session.role));
  const query = await searchParams;
  const showingPage = parsePageParams(query);
  const servicePage = parsePageParams({ page: query.servicePage, pageSize: query.pageSize });
  const timeoutMinutes = await getOfferTimeoutMinutes();

  const [showings, showingTotal, services, serviceTotal, fallback, fallbackTotal, realtors, openShowings] = await Promise.all([
    prisma.showing.findMany({
      orderBy: { startsAt: "desc" },
      include: { buyer: true, realtor: { include: { user: true } } },
      skip: showingPage.skip,
      take: showingPage.take,
    }),
    prisma.showing.count(),
    prisma.serviceBooking.findMany({
      orderBy: { updatedAt: "desc" },
      include: { journey: { include: { buyer: true } } },
      skip: servicePage.skip,
      take: servicePage.take,
    }),
    prisma.serviceBooking.count(),
    prisma.showing.findMany({
      where: { status: SHOWING_STATUS.FALLBACK },
      include: { buyer: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.showing.count({ where: { status: SHOWING_STATUS.FALLBACK } }),
    prisma.realtorProfile.findMany({
      where: fictionalAgentWhere(),
      include: { user: true },
      orderBy: { rating: "desc" },
      take: 50,
    }),
    prisma.showing.count({ where: { status: { in: ["MATCHED", "CLAIMED", "ACCEPTED"] } } }),
  ]);

  return (
    <Container className="py-12">
      <PageIntro
        eyebrow="Admin"
        title="Every showing and service booking."
        lede="Dispatch timeouts, the broker fallback queue, showings, and service bookings. Compliance and the audit log are in the header."
      />
      <div className="mt-4">
        <Flash message={queryValue(query.error)} />
        {queryValue(query.timeout) === "1" ? <Flash message="Offer timeout updated." tone="ok" /> : null}
        {queryValue(query.expired) === "1" ? <Flash message="Expired offers processed." tone="ok" /> : null}
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Panel>
          <h2 className="font-serif text-2xl text-forest-950">Offer timeout</h2>
          <p className="mt-2 text-sm text-muted">Unclaimed offers expire after this many minutes, then escalate.</p>
          <form action={updateOfferTimeout} className="mt-4 flex flex-wrap items-end gap-2">
            <label className="w-full max-w-40">
              <span className="sr-only">Timeout minutes</span>
              <input className={inputClass} name="timeoutMinutes" type="number" min={1} max={1440} defaultValue={timeoutMinutes} />
            </label>
            <button className={btnPrimary} type="submit">
              Save timeout
            </button>
          </form>
          <form action={runExpiredOffers} className="mt-3">
            <button className={btnGhost} type="submit">
              Process expired offers now
            </button>
          </form>
        </Panel>
        <Panel>
          <h2 className="font-serif text-2xl text-forest-950">Broker fallback queue</h2>
          {fallbackTotal === 0 ? (
            <div className="mt-3">
              <p className="text-sm text-muted">No showings are waiting on the broker.</p>
            </div>
          ) : null}
          {fallbackTotal > fallback.length ? (
            <p className="mt-2 text-sm text-muted">Showing the first {fallback.length} of {fallbackTotal} fallback requests.</p>
          ) : null}
          <ul className="mt-3 space-y-3">
            {fallback.map((showing) => (
              <li key={showing.id} className="rounded-2xl border border-forest-900/10 px-3 py-3">
                <p className="font-semibold text-forest-950">{showing.addressLabel}</p>
                <p className="text-sm text-muted">{showing.buyer.name}</p>
                <form action={assignFallbackShowing} className="mt-2 flex flex-wrap gap-2">
                  <input type="hidden" name="showingId" value={showing.id} />
                  <select className={inputClass} name="realtorId" required>
                    {realtors.map((realtor) => (
                      <option key={realtor.id} value={realtor.id}>
                        {realtor.user.name}
                      </option>
                    ))}
                  </select>
                  <button className={btnGhost} type="submit">
                    Assign agent
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <dl className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          ["Showings", String(showingTotal)],
          ["Open visits", String(openShowings)],
          ["Service bookings", String(serviceTotal)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-3xl border border-forest-900/10 bg-white px-5 py-4">
            <dt className="text-xs uppercase tracking-wider text-muted">{label}</dt>
            <dd className="mt-1 font-serif text-4xl text-forest-950">{value}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-10">
        <h2 className="font-serif text-3xl text-forest-950">Showings</h2>
        <div className="mt-4 grid gap-3 md:hidden">
          {showings.map((showing) => (
            <Panel key={showing.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link className="font-semibold text-forest-950 underline-offset-4 hover:underline" href={`/showings/${showing.id}`}>
                    {showing.addressLabel}
                  </Link>
                  <p className="mt-1 text-sm text-muted">{formatHalifax(showing.startsAt)}</p>
                  <p className="mt-1 text-sm text-forest-800">
                    {showing.buyer.name} · {showing.realtor?.user.name ?? "No agent"}
                  </p>
                </div>
                <StatusPill status={showing.status} label={SHOWING_LABEL[showing.status] ?? showing.status} />
              </div>
            </Panel>
          ))}
        </div>
        <div className="table-scroll mt-4 hidden rounded-3xl border border-forest-900/10 bg-white md:block">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-forest-900/10 text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">When</th>
                <th className="px-4 py-3 font-medium">Home</th>
                <th className="px-4 py-3 font-medium">Buyer</th>
                <th className="px-4 py-3 font-medium">Agent</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {showings.map((showing) => (
                <tr key={showing.id} className="border-b border-forest-900/5 last:border-0">
                  <td className="px-4 py-3 whitespace-nowrap">{formatHalifax(showing.startsAt)}</td>
                  <td className="px-4 py-3">
                    <Link className="font-semibold text-forest-800 underline-offset-4 hover:underline" href={`/showings/${showing.id}`}>
                      {showing.addressLabel}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{showing.buyer.name}</td>
                  <td className="px-4 py-3">{showing.realtor?.user.name ?? "—"}</td>
                  <td className="px-4 py-3">
                    <StatusPill status={showing.status} label={SHOWING_LABEL[showing.status] ?? showing.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <PaginationLinks page={showingPage.page} pageSize={showingPage.pageSize} total={showingTotal} path="/admin" />
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-3xl text-forest-950">Services</h2>
        <div className="mt-4 grid gap-3 md:hidden">
          {services.length === 0 ? <EmptyState title="No service bookings yet" body="Inspection, radon, lawyer, mortgage, and insurance requests will appear here." /> : null}
          {services.map((service) => (
            <Panel key={service.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-forest-950">{humanizeToken(service.kind)}</p>
                  <p className="mt-1 text-sm text-muted">{service.journey.addressLabel}</p>
                  <p className="mt-1 text-sm text-forest-800">
                    {service.journey.buyer.name} · {service.providerName}
                  </p>
                  <p className="mt-1 text-sm text-muted">{service.scheduledFor ?? "No date yet"}</p>
                </div>
                <StatusPill status={service.status} label={SERVICE_LABEL[service.status] ?? service.status} />
              </div>
            </Panel>
          ))}
        </div>
        <div className="table-scroll mt-4 hidden rounded-3xl border border-forest-900/10 bg-white md:block">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-forest-900/10 text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Buyer</th>
                <th className="px-4 py-3 font-medium">Purchase</th>
                <th className="px-4 py-3 font-medium">Service</th>
                <th className="px-4 py-3 font-medium">Provider</th>
                <th className="px-4 py-3 font-medium">When</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {services.length === 0 ? (
                <tr>
                  <td className="px-4 py-4 text-muted" colSpan={6}>
                    No service bookings yet.
                  </td>
                </tr>
              ) : null}
              {services.map((service) => (
                <tr key={service.id} className="border-b border-forest-900/5 last:border-0">
                  <td className="px-4 py-3">{service.journey.buyer.name}</td>
                  <td className="px-4 py-3">{service.journey.addressLabel}</td>
                  <td className="px-4 py-3">{humanizeToken(service.kind)}</td>
                  <td className="px-4 py-3">{service.providerName}</td>
                  <td className="px-4 py-3">{service.scheduledFor ?? "—"}</td>
                  <td className="px-4 py-3">
                    <StatusPill status={service.status} label={SERVICE_LABEL[service.status] ?? service.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <PaginationLinks
          page={servicePage.page}
          pageSize={servicePage.pageSize}
          total={serviceTotal}
          path="/admin"
          extraParams={{ page: String(showingPage.page) }}
          pageKey="servicePage"
        />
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
