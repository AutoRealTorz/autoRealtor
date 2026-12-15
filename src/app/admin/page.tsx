import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { StatusPill } from "@/components/status-pill";
import { Container, PageIntro } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ROLES, SERVICE_LABEL, SHOWING_LABEL, homeForRole } from "@/lib/domain";
import { formatHalifax } from "@/lib/time";

export const metadata: Metadata = { title: "All bookings" };

export default async function AdminPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/admin");
  if (session.role !== ROLES.ADMIN) redirect(homeForRole(session.role));

  const [showings, services] = await Promise.all([
    prisma.showing.findMany({
      orderBy: { startsAt: "desc" },
      include: { buyer: true, realtor: { include: { user: true } } },
    }),
    prisma.serviceBooking.findMany({
      orderBy: { updatedAt: "desc" },
      include: { journey: { include: { buyer: true } } },
    }),
  ]);

  const openShowings = showings.filter((showing) => showing.status === "MATCHED" || showing.status === "ACCEPTED").length;

  return (
    <Container className="py-12">
      <PageIntro
        eyebrow="Admin"
        title="Every showing and service booking."
        lede="This view is read-only. Buyers and realtors change status from their own files."
      />
      <dl className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          ["Showings", String(showings.length)],
          ["Open visits", String(openShowings)],
          ["Service bookings", String(services.length)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-3xl border border-forest-900/10 bg-white px-5 py-4">
            <dt className="text-xs uppercase tracking-wider text-muted">{label}</dt>
            <dd className="mt-1 font-serif text-4xl text-forest-950">{value}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-10">
        <h2 className="font-serif text-3xl text-forest-950">Showings</h2>
        <div className="mt-4 overflow-x-auto rounded-3xl border border-forest-900/10 bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-forest-900/10 text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">When</th>
                <th className="px-4 py-3 font-medium">Home</th>
                <th className="px-4 py-3 font-medium">Buyer</th>
                <th className="px-4 py-3 font-medium">Realtor</th>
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
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-3xl text-forest-950">Services</h2>
        <div className="mt-4 overflow-x-auto rounded-3xl border border-forest-900/10 bg-white">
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
                  <td className="px-4 py-3">{service.kind}</td>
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
      </section>
    </Container>
  );
}
