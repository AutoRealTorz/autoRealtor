import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { canAccessShowing } from "@/lib/access-control";
import { ROLES } from "@/lib/domain";
import { buildShowingIcs, showingCalendarDescription } from "@/lib/ics";
import { formatHalifax } from "@/lib/time";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  const { id } = await context.params;
  if (!session) {
    return new Response("Sign in to download this calendar file.", { status: 401 });
  }

  const showing = await prisma.showing.findUnique({
    where: { id },
    include: { listing: true, realtor: { include: { user: true } }, buyer: true },
  });
  if (!showing) return new Response("Not found", { status: 404 });

  const profile =
    session.role === ROLES.REALTOR ? await prisma.realtorProfile.findUnique({ where: { userId: session.userId } }) : null;
  const allowed = canAccessShowing(
    { userId: session.userId, role: session.role, realtorProfileId: profile?.id ?? null },
    showing,
  );
  if (!allowed) return new Response("Not found", { status: 404 });

  const brokerage = showing.realtor?.brokerage ?? "Keller Williams Select Realty";
  const ics = buildShowingIcs({
    uid: `${showing.id}@demo.gondova.ca`,
    startsAt: showing.startsAt,
    durationMinutes: showing.durationMinutes,
    summary: `Showing: ${showing.addressLabel}`,
    location: showing.addressLabel,
    description: showingCalendarDescription({
      mlsNumber: showing.listing?.fakeMlsNumber,
      address: showing.addressLabel,
      buyerWindow: formatHalifax(showing.startsAt),
      brokerage,
      realtorName: showing.realtor?.user.name,
    }),
    organizerName: showing.realtor?.user.name,
    organizerEmail: showing.realtor?.user.email,
  });

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="showing-${showing.id}.ics"`,
    },
  });
}
