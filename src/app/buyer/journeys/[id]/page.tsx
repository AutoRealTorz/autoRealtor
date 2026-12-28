import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requestService, saveEstimate, setTaskStatus, updateService } from "@/app/actions/journey";
import { openTransactionFile } from "@/app/actions/transactions";
import { CashbackCalculator } from "@/components/cashback-calculator";
import { Flash } from "@/components/flash";
import { StatusPill } from "@/components/status-pill";
import { Container, Panel, btnDanger, btnGhost, btnPrimary, inputClass } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { ADVICE_DISCLAIMER } from "@/lib/copy";
import { prisma } from "@/lib/db";
import { JOURNEY_PHASES } from "@/lib/journey";
import { ROLES, SERVICE_LABEL, TASK_LABEL, TASK_STATUS, homeForRole, queryValue } from "@/lib/domain";
import { SERVICE_CATALOG } from "@/lib/services";

export const metadata: Metadata = { title: "Purchase file" };

export default async function JourneyPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (!session) redirect("/login?next=/buyer");
  if (session.role !== ROLES.BUYER) redirect(homeForRole(session.role));

  const { id } = await params;
  const query = await searchParams;
  const journey = await prisma.purchaseJourney.findUnique({
    where: { id },
    include: {
      tasks: { orderBy: { sortOrder: "asc" } },
      services: true,
      realtor: { include: { user: true } },
      showing: true,
      transaction: true,
    },
  });
  if (!journey || journey.buyerId !== session.userId) notFound();

  const done = journey.tasks.filter((task) => task.status === "DONE").length;
  const progress = Math.round((done / journey.tasks.length) * 100);
  const servicesByKind = new Map(journey.services.map((service) => [service.kind, service]));

  return (
    <Container className="py-8 lg:py-12">
      <Link className="text-sm font-semibold text-forest-800 underline-offset-4 hover:underline" href="/buyer">
        My file
      </Link>
      <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">{journey.neighbourhood}</p>
      <h1 className="mt-2 max-w-3xl font-serif text-4xl tracking-tight text-forest-950 sm:text-5xl">{journey.addressLabel}</h1>
      <p className="mt-3 text-sm text-muted">
        {journey.realtor ? `With ${journey.realtor.user.name}, ${journey.realtor.brokerage}` : "No agent on this file"}
        {journey.showing ? ` · showing ${journey.showing.status.toLowerCase()}` : ""}
      </p>
      <form action={openTransactionFile} className="mt-4">
        <input type="hidden" name="journeyId" value={journey.id} />
        <button className={btnPrimary} type="submit">
          {journey.transaction ? "Open transaction file" : "Move forward and open transaction file"}
        </button>
      </form>
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="space-y-8">
          <div>
            <div className="flex items-center justify-between text-sm text-forest-800">
              <span>
                {done} of {journey.tasks.length} steps done
              </span>
              <span>{progress}%</span>
            </div>
            <div className="mt-2 h-2 rounded-full bg-forest-900/10">
              <div className="h-2 rounded-full bg-forest-600" style={{ width: `${progress}%` }} />
            </div>
            {queryValue(query.error) ? (
              <div className="mt-4">
                <Flash message={queryValue(query.error)} />
              </div>
            ) : null}
          </div>
          {JOURNEY_PHASES.map((phase) => (
            <section key={phase}>
              <h2 className="font-serif text-3xl text-forest-950">{phase}</h2>
              <ol className="mt-4 space-y-4 border-l border-gold-500/70 pl-5">
                {journey.tasks
                  .filter((task) => task.phase === phase)
                  .map((task) => (
                    <li key={task.id} className="rounded-3xl border border-forest-900/10 bg-white p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <h3 className="font-semibold text-forest-950">{task.title}</h3>
                        <StatusPill status={task.status} label={TASK_LABEL[task.status] ?? task.status} />
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-forest-900">{task.detail}</p>
                      <p className="mt-3 rounded-2xl bg-gold-200/60 px-3 py-3 text-sm leading-relaxed text-forest-950">
                        {task.advice}
                      </p>
                      <form action={setTaskStatus} className="mt-4 flex flex-wrap items-center gap-2">
                        <input type="hidden" name="taskId" value={task.id} />
                        <label className="sr-only" htmlFor={`status-${task.id}`}>
                          Status for {task.title}
                        </label>
                        <select
                          id={`status-${task.id}`}
                          key={task.status}
                          className={`${inputClass} max-w-48`}
                          name="status"
                          defaultValue={task.status}
                        >
                          <option value={TASK_STATUS.TODO}>To do</option>
                          <option value={TASK_STATUS.IN_PROGRESS}>In progress</option>
                          <option value={TASK_STATUS.DONE}>Done</option>
                        </select>
                        <button className={btnGhost} type="submit">
                          Update
                        </button>
                      </form>
                    </li>
                  ))}
              </ol>
            </section>
          ))}
          <p className="text-sm leading-relaxed text-muted">{ADVICE_DISCLAIMER}</p>
        </div>

        <div className="space-y-5">
          <Panel>
            <h2 className="font-serif text-2xl text-forest-950">Cashback estimate</h2>
            {queryValue(query.saved) === "1" ? (
              <div className="mt-4">
                <Flash message="Estimate saved on this purchase." tone="ok" />
              </div>
            ) : null}
            <div className="mt-4">
              <CashbackCalculator
                initialPrice={journey.price}
                initialRate={journey.commissionRatePercent}
                saveAction={saveEstimate}
                journeyId={journey.id}
              />
            </div>
          </Panel>
          <Panel>
            <h2 className="font-serif text-2xl text-forest-950">Services</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              These are request forms. Booking one tracks a status on your file. Gondova does not name or hire a provider.
            </p>
            <div className="mt-4 space-y-4">
              {SERVICE_CATALOG.map((service) => {
                const booking = servicesByKind.get(service.kind);
                return (
                  <article key={service.kind} className="rounded-2xl border border-forest-900/10 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-forest-950">{service.label}</h3>
                        <p className="text-sm text-muted">{service.providerName}</p>
                      </div>
                      {booking ? (
                        <StatusPill status={booking.status} label={SERVICE_LABEL[booking.status] ?? booking.status} />
                      ) : null}
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-forest-900">{service.summary}</p>
                    {booking?.scheduledFor ? (
                      <p className="mt-2 text-sm text-forest-800">Scheduled for {booking.scheduledFor}</p>
                    ) : null}
                    {!booking || booking.status === "CANCELLED" ? (
                      <form action={requestService} className="mt-3">
                        <input type="hidden" name="journeyId" value={journey.id} />
                        <input type="hidden" name="kind" value={service.kind} />
                        <button className={btnPrimary} type="submit">
                          {booking ? "Request again" : "Request this service"}
                        </button>
                      </form>
                    ) : (
                      <form action={updateService} className="mt-3 space-y-3">
                        <input type="hidden" name="bookingId" value={booking.id} />
                        {booking.status === "REQUESTED" ? (
                          <label className="block text-sm">
                            <span className="mb-1.5 block font-medium text-forest-900">Appointment date</span>
                            <input className={inputClass} type="date" name="scheduledFor" />
                          </label>
                        ) : null}
                        <div className="flex flex-wrap gap-2">
                          {booking.status === "REQUESTED" ? (
                            <button className={btnPrimary} name="intent" value="schedule" type="submit">
                              Mark scheduled
                            </button>
                          ) : null}
                          {booking.status !== "COMPLETED" ? (
                            <button className={btnGhost} name="intent" value="complete" type="submit">
                              Mark complete
                            </button>
                          ) : null}
                          {booking.status !== "COMPLETED" ? (
                            <button className={btnDanger} name="intent" value="cancel" type="submit">
                              Cancel
                            </button>
                          ) : null}
                        </div>
                      </form>
                    )}
                  </article>
                );
              })}
            </div>
          </Panel>
        </div>
      </div>
    </Container>
  );
}
