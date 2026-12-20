import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Container, PageIntro } from "@/components/ui";
import { parseAuditPayload } from "@/lib/audit";
import { PaginationLinks } from "@/components/pagination-links";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ROLES, homeForRole } from "@/lib/domain";
import { AUDIT_PAGE_SIZE, parsePageParams } from "@/lib/pagination";
import { formatHalifax } from "@/lib/time";

export const metadata: Metadata = { title: "Audit log" };

export default async function AuditLogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (!session) redirect("/login?next=/admin/audit");
  if (session.role !== ROLES.ADMIN) redirect(homeForRole(session.role));
  const page = parsePageParams(await searchParams, { pageSize: AUDIT_PAGE_SIZE });

  const [events, total] = await Promise.all([
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      skip: page.skip,
      take: page.take,
      include: { actor: true },
    }),
    prisma.auditLog.count(),
  ]);

  return (
    <Container className="py-12">
      <PageIntro
        eyebrow="Broker"
        title="Append-only compliance audit log"
        lede="Showing requests, CASL consent and unsubscribe, dispatch offer/claim/timeout/escalation, WWREI and BBA acceptance, partner referral consent, and broker rebate approval."
      />
      <div className="mt-8 grid gap-3 md:hidden">
        {events.length === 0 ? <p className="text-sm text-muted">No audit events yet.</p> : null}
        {events.map((event) => (
          <article key={event.id} className="rounded-3xl border border-forest-900/10 bg-white p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-700">{event.eventType.replaceAll("_", " ")}</p>
            <p className="mt-2 text-sm font-semibold text-forest-950">{event.summary}</p>
            <p className="mt-1 text-sm text-muted">
              {formatHalifax(event.createdAt)} · {event.actor?.name ?? "System"}
            </p>
            <details className="mt-2">
              <summary className="cursor-pointer text-xs font-semibold text-forest-800">Event details</summary>
              <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-all text-xs text-muted">{JSON.stringify(parseAuditPayload(event.payloadJson))}</pre>
            </details>
          </article>
        ))}
      </div>
      <div className="table-scroll mt-8 hidden rounded-3xl border border-forest-900/10 bg-white md:block">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-forest-900/10 text-xs uppercase tracking-wider text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">When</th>
              <th className="px-4 py-3 font-medium">Event</th>
              <th className="px-4 py-3 font-medium">Actor</th>
              <th className="px-4 py-3 font-medium">Summary</th>
            </tr>
          </thead>
          <tbody>
            {events.length === 0 ? (
              <tr>
                <td className="px-4 py-4 text-muted" colSpan={4}>
                  No audit events yet.
                </td>
              </tr>
            ) : null}
            {events.map((event) => (
              <tr key={event.id} className="border-b border-forest-900/5 align-top last:border-0">
                <td className="px-4 py-3 whitespace-nowrap">{formatHalifax(event.createdAt)}</td>
                <td className="px-4 py-3 font-semibold text-forest-950">{event.eventType.replaceAll("_", " ")}</td>
                <td className="px-4 py-3">{event.actor?.name ?? "System"}</td>
                <td className="px-4 py-3">
                  {event.summary}
                  <pre className="mt-1 overflow-x-auto whitespace-pre-wrap break-all text-xs text-muted">{JSON.stringify(parseAuditPayload(event.payloadJson))}</pre>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <PaginationLinks page={page.page} pageSize={page.pageSize} total={total} path="/admin/audit" />
    </Container>
  );
}
