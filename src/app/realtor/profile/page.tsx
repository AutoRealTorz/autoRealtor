import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { updateRealtorProfile } from "@/app/actions/profile";
import { Flash } from "@/components/flash";
import { Container, PageIntro, Panel, btnPrimary } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ROLES, homeForRole, queryValue } from "@/lib/domain";
import { NEIGHBOURHOODS } from "@/lib/neighbourhoods";
import { WEEKDAYS, formatClock } from "@/lib/time";

export const metadata: Metadata = { title: "Areas and hours" };

export default async function RealtorProfilePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (!session) redirect("/login?next=/realtor/profile");
  if (session.role !== ROLES.REALTOR) redirect(homeForRole(session.role));
  const profile = await prisma.realtorProfile.findUnique({
    where: { userId: session.userId },
    include: { areas: true, windows: true },
  });
  if (!profile) redirect("/realtor");

  const query = await searchParams;
  const selected = new Set(profile.areas.map((area) => area.neighbourhood));
  const byDay = new Map(profile.windows.map((window) => [window.dayOfWeek, window]));

  return (
    <Container className="py-12">
      <PageIntro
        eyebrow="Dispatch rules"
        title="Where you work, and when."
        lede="The matcher uses these neighbourhoods and weekly hours, along with your sample rating. Turn accepting off and new requests skip you."
      />
      <Panel className="mt-8 max-w-3xl">
        <Flash message={queryValue(query.error)} />
        <Flash message={queryValue(query.saved) === "1" ? "Saved." : ""} tone="ok" />
        <form action={updateRealtorProfile} className="mt-4 space-y-6">
          <label className="flex items-center gap-3 text-sm font-medium text-forest-950">
            <input type="checkbox" name="active" defaultChecked={profile.active} className="h-4 w-4 accent-forest-700" />
            Accepting showing requests
          </label>
          <fieldset>
            <legend className="text-sm font-medium text-forest-900">Service areas</legend>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {NEIGHBOURHOODS.map((name) => (
                <label key={name} className="flex items-center gap-2 text-sm text-forest-900">
                  <input
                    type="checkbox"
                    name="area"
                    value={name}
                    defaultChecked={selected.has(name)}
                    className="h-4 w-4 accent-forest-700"
                  />
                  {name}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="text-sm font-medium text-forest-900">Weekly hours (Halifax)</legend>
            <div className="mt-3 space-y-3">
              {WEEKDAYS.map((day) => {
                const window = byDay.get(day.dayOfWeek);
                return (
                  <div key={day.dayOfWeek} className="grid items-center gap-2 sm:grid-cols-[9rem_auto_1fr_1fr]">
                    <label className="flex items-center gap-2 text-sm text-forest-900">
                      <input
                        type="checkbox"
                        name={`d-${day.dayOfWeek}-on`}
                        defaultChecked={Boolean(window)}
                        className="h-4 w-4 accent-forest-700"
                      />
                      {day.label}
                    </label>
                    <span className="hidden sm:block" />
                    <input
                      className="rounded-xl border border-forest-900/15 px-3 py-2 text-sm"
                      type="time"
                      name={`d-${day.dayOfWeek}-start`}
                      defaultValue={window ? formatClock(window.startMinutes) : "09:00"}
                    />
                    <input
                      className="rounded-xl border border-forest-900/15 px-3 py-2 text-sm"
                      type="time"
                      name={`d-${day.dayOfWeek}-end`}
                      defaultValue={window ? formatClock(window.endMinutes) : "18:00"}
                    />
                  </div>
                );
              })}
            </div>
          </fieldset>
          <button className={btnPrimary} type="submit">
            Save profile
          </button>
        </form>
      </Panel>
    </Container>
  );
}
