"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ROLES } from "@/lib/domain";
import { isNeighbourhood } from "@/lib/neighbourhoods";
import { WEEKDAYS, parseClock } from "@/lib/time";

export async function updateRealtorProfile(formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== ROLES.REALTOR) redirect("/login?next=/realtor/profile");
  const profile = await prisma.realtorProfile.findUnique({ where: { userId: session.userId } });
  if (!profile) redirect("/");

  const areas = [...new Set(formData.getAll("area").map(String).filter(isNeighbourhood))];
  if (areas.length === 0) {
    redirect("/realtor/profile?error=" + encodeURIComponent("Choose at least one neighbourhood."));
  }

  const windows: { dayOfWeek: number; startMinutes: number; endMinutes: number }[] = [];
  for (const day of WEEKDAYS) {
    if (formData.get(`d-${day.dayOfWeek}-on`) !== "on") continue;
    const start = parseClock(String(formData.get(`d-${day.dayOfWeek}-start`) ?? ""));
    const end = parseClock(String(formData.get(`d-${day.dayOfWeek}-end`) ?? ""));
    if (start === null || end === null || start >= end) {
      redirect(
        "/realtor/profile?error=" +
          encodeURIComponent(`Set a start and an end for ${day.label}, with the end after the start.`),
      );
    }
    windows.push({ dayOfWeek: day.dayOfWeek, startMinutes: start, endMinutes: end });
  }

  const active = formData.get("active") === "on";
  await prisma.$transaction([
    prisma.serviceArea.deleteMany({ where: { realtorId: profile.id } }),
    prisma.availabilityWindow.deleteMany({ where: { realtorId: profile.id } }),
    prisma.realtorProfile.update({
      where: { id: profile.id },
      data: {
        active,
        areas: { create: areas.map((neighbourhood) => ({ neighbourhood })) },
        windows: { create: windows },
      },
    }),
  ]);

  revalidatePath("/realtor");
  revalidatePath("/realtor/profile");
  redirect("/realtor/profile?saved=1");
}
