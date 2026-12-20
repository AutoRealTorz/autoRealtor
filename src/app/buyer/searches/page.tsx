import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { deleteSavedSearch, runSavedSearchAlerts, updateSavedSearch } from "@/app/actions/searches";
import { Flash } from "@/components/flash";
import { Container, EmptyState, PageIntro, Panel, btnDanger, btnGhost, btnPrimary, inputClass } from "@/components/ui";
import { describeCriteria, parseSavedSearchCriteria } from "@/lib/alerts";
import { getSession } from "@/lib/auth";
import { PaginationLinks } from "@/components/pagination-links";
import { prisma } from "@/lib/db";
import { ROLES, homeForRole, queryValue } from "@/lib/domain";
import { parsePageParams } from "@/lib/pagination";
import { formatHalifax } from "@/lib/time";

export const metadata: Metadata = { title: "Saved searches" };

export default async function SavedSearchesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (!session) redirect("/login?next=/buyer/searches");
  if (session.role !== ROLES.BUYER) redirect(homeForRole(session.role));
  const query = await searchParams;
  const page = parsePageParams(query);

  const [searches, total] = await Promise.all([
    prisma.savedSearch.findMany({
      where: { userId: session.userId },
      include: { hits: { where: { kind: { not: "PREVIEW" } }, orderBy: { createdAt: "desc" }, take: 5 } },
      orderBy: { createdAt: "desc" },
      skip: page.skip,
      take: page.take,
    }),
    prisma.savedSearch.count({ where: { userId: session.userId } }),
  ]);

  return (
    <Container className="py-8 lg:py-12">
      <PageIntro
        eyebrow="Buyer"
        title="Saved searches and alerts"
        lede="Save map and filter criteria, choose instant, daily, or weekly alerts, then preview or run alerts from this portal."
      />
      <div className="mt-6 flex flex-wrap gap-3">
        <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-forest-800 underline-offset-4 hover:underline" href="/listings">
          Back to search
        </Link>
        <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-forest-800 underline-offset-4 hover:underline" href="/buyer/consent">
          CASL consent centre
        </Link>
      </div>
      {queryValue(query.saved) === "1" ? (
        <div className="mt-4">
          <Flash message="Search saved. Alerts need express CASL consent before they can be delivered." tone="ok" />
        </div>
      ) : null}
      {queryValue(query.error) ? (
        <div className="mt-4">
          <Flash message={queryValue(query.error)} />
        </div>
      ) : null}
      {queryValue(query.ran) === "1" ? (
        <div className="mt-4">
          <Flash
            message={`Alert run finished. Delivered ${queryValue(query.delivered) || "0"}, blocked ${queryValue(query.blocked) || "0"}${queryValue(query.preview) === "1" ? " (preview only)" : ""}.`}
            tone="ok"
          />
        </div>
      ) : null}

      <Panel className="mt-8">
        <h2 className="font-serif text-2xl text-forest-950">Run alerts</h2>
        <p className="mt-2 text-sm text-muted">
          Preview matching homes, send demo alert messages, or simulate a quiet-hours SMS hold in America/Halifax.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <form action={runSavedSearchAlerts}>
            <input type="hidden" name="preview" value="1" />
            <button className={btnGhost} type="submit">
              Preview alerts
            </button>
          </form>
          <form action={runSavedSearchAlerts}>
            <button className={btnPrimary} type="submit">
              Run alerts
            </button>
          </form>
          <form action={runSavedSearchAlerts}>
            <input type="hidden" name="forceQuietHours" value="1" />
            <button className={btnGhost} type="submit">
              Run alerts during quiet hours
            </button>
          </form>
        </div>
      </Panel>

      <div className="mt-8 grid gap-4">
        {searches.length === 0 ? (
          <EmptyState
            title="No saved searches yet"
            body="Save a map and filter combination from search, then choose how often alerts should run."
            action={
              <Link className={btnPrimary} href="/listings">
                Open search
              </Link>
            }
          />
        ) : null}
        {searches.map((search) => {
          const criteria = parseSavedSearchCriteria(JSON.parse(search.criteriaJson) as unknown);
          return (
            <Panel key={search.id}>
              <h2 className="font-serif text-2xl text-forest-950">{search.name}</h2>
              <p className="mt-2 text-sm text-muted">{describeCriteria(criteria)}</p>
              <p className="mt-1 text-sm text-forest-800">
                {search.alertFrequency.toLowerCase()} · {search.active ? "alerts on" : "paused"}
                {search.lastRunAt ? ` · last run ${formatHalifax(search.lastRunAt)}` : ""}
              </p>
              <form action={updateSavedSearch} className="mt-4 grid gap-3 sm:flex sm:flex-wrap sm:items-end">
                <input type="hidden" name="searchId" value={search.id} />
                <label className="min-w-0 sm:w-44">
                  <span className="mb-1 block text-xs font-medium">Frequency</span>
                  <select className={inputClass} name="alertFrequency" defaultValue={search.alertFrequency}>
                    <option value="INSTANT">Instant</option>
                    <option value="DAILY">Daily</option>
                    <option value="WEEKLY">Weekly</option>
                  </select>
                </label>
                <label className="flex min-h-11 items-center gap-2 text-sm">
                  <input className="h-5 w-5 accent-forest-700" type="checkbox" name="active" defaultChecked={search.active} />
                  Active
                </label>
                <button className={btnGhost} type="submit">
                  Update
                </button>
              </form>
              <form action={deleteSavedSearch} className="mt-3">
                <input type="hidden" name="searchId" value={search.id} />
                <button className={btnDanger} type="submit">
                  Delete search
                </button>
              </form>
              {search.hits.length > 0 ? (
                <ul className="mt-4 space-y-1 text-sm text-forest-900">
                  {search.hits.map((hit) => (
                    <li key={hit.id}>
                      {hit.kind}: {hit.summary}
                      {hit.blockedReason ? ` · ${hit.blockedReason}` : hit.delivered ? " · delivered" : ""}
                    </li>
                  ))}
                </ul>
          ) : null}
        </Panel>
      );
    })}
      </div>
      <PaginationLinks page={page.page} pageSize={page.pageSize} total={total} path="/buyer/searches" />
    </Container>
  );
}
