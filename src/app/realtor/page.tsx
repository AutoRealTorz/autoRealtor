import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { StatusPill } from "@/components/status-pill";
import { Container, PageIntro, Panel } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ROLES, SHOWING_LABEL, SHOWING_STATUS, homeForRole } from "@/lib/domain";
import { weekdayLabel } from "@/lib/format";
import { formatClock, formatHalifax } from "@/lib/time";

export const metadata: Metadata = { title: "Requests" };

export default async function RealtorPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/realtor");
  if (session.role !== ROLES.REALTOR) redirect(homeForRole(session.role));

  const profile = await prisma.realtorProfile.findUnique({
    where: { userId: session.userId },
    include: {
      areas: { orderBy: { neighbourhood: "asc" } },
      windows: { orderBy: { dayOfWeek: "asc" } },
      showings: {
        orderBy: { startsAt: "asc" },
        include: { buyer: true },
      },
    },
  });
  if (!profile) {
    return (
      <Container className="py-12">
        <PageIntro title="No realtor profile is attached to this account." />
      </Container>
    );
  }

  const now = new Date();
  const waiting = profile.showings.filter((showing) => showing.status === SHOWING_STATUS.MATCHED);
  const accepted = profile.showings.filter(
    (showing) => showing.status === SHOWING_STATUS.ACCEPTED && showing.startsAt >= now,
  );
  const earlier = profile.showings.filter((showing) => !waiting.includes(showing) && !accepted.includes(showing));

  return (
    <Container className="py-12">
      <PageIntro
        eyebrow={profile.brokerage}
        title={session.name}
        lede={profile.bio}
      />
      <p className="mt-4 text-sm text-forest-800">
        Sample licence {profile.licenceNumber} · {profile.rating.toFixed(1)} from {profile.reviewCount} sample reviews ·{" "}
        {profile.active ? "Accepting requests" : "Paused"}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {profile.areas.map((area) => (
          <span key={area.id} className="rounded-full bg-forest-100 px-3 py-1 text-sm text-forest-900">
            {area.neighbourhood}
          </span>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted">
        {profile.windows.length === 0
          ? "No weekly hours set."
          : profile.windows
              .map((window) => `${weekdayLabel(window.dayOfWeek)} ${formatClock(window.startMinutes)}–${formatClock(window.endMinutes)}`)
              .join(" · ")}
      </p>
      <Link className="mt-4 inline-flex text-sm font-semibold text-forest-800 underline-offset-4 hover:underline" href="/realtor/profile">
        Edit areas and hours
      </Link>

      <section className="mt-10">
        <h2 className="font-serif text-3xl text-forest-950">Waiting on you</h2>
        <div className="mt-4 grid gap-4">
          {waiting.length === 0 ? <p className="text-sm text-muted">No requests are waiting.</p> : null}
          {waiting.map((showing) => (
            <ShowingRow key={showing.id} showing={showing} />
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-3xl text-forest-950">Accepted</h2>
        <div className="mt-4 grid gap-4">
          {accepted.length === 0 ? <p className="text-sm text-muted">No accepted visits yet.</p> : null}
          {accepted.map((showing) => (
            <ShowingRow key={showing.id} showing={showing} />
          ))}
        </div>
      </section>

      {earlier.length > 0 ? (
        <section className="mt-10">
          <h2 className="font-serif text-3xl text-forest-950">Earlier</h2>
          <div className="mt-4 grid gap-4">
            {earlier.map((showing) => (
              <ShowingRow key={showing.id} showing={showing} />
            ))}
          </div>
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
        <Link className="text-sm font-semibold text-forest-800 underline-offset-4 hover:underline" href={`/showings/${showing.id}`}>
          Open
        </Link>
      </div>
    </Panel>
  );
}
