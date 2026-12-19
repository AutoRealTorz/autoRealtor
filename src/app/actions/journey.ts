"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { estimateCashback } from "@/lib/cashback";
import { prisma } from "@/lib/db";
import {
  CASHBACK_STATUS,
  JOURNEY_MILESTONES,
  ROLES,
  SERVICE_STATUS,
  TASK_STATUS,
  type JourneyMilestone,
  type ServiceStatus,
  type TaskStatus,
} from "@/lib/domain";
import { canAdvanceMilestone, canMarkCashbackPaid } from "@/lib/journey-transitions";
import { serviceByKind } from "@/lib/services";

async function ownedJourney(journeyId: string, userId: string) {
  const journey = await prisma.purchaseJourney.findUnique({ where: { id: journeyId } });
  if (!journey || journey.buyerId !== userId) return null;
  return journey;
}

function back(journeyId: string, message: string) {
  redirect(`/buyer/journeys/${journeyId}?error=${encodeURIComponent(message)}`);
}

export async function setTaskStatus(formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== ROLES.BUYER) redirect("/login?next=/buyer");
  const taskId = String(formData.get("taskId") ?? "");
  const status = String(formData.get("status") ?? "");
  if (status !== TASK_STATUS.TODO && status !== TASK_STATUS.IN_PROGRESS && status !== TASK_STATUS.DONE) {
    redirect("/buyer");
  }
  const task = await prisma.journeyTask.findUnique({ where: { id: taskId }, include: { journey: true } });
  if (!task || task.journey.buyerId !== session.userId) redirect("/buyer");
  await prisma.journeyTask.update({ where: { id: taskId }, data: { status: status satisfies TaskStatus } });
  revalidatePath(`/buyer/journeys/${task.journeyId}`);
  revalidatePath("/buyer");
}

export async function requestService(formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== ROLES.BUYER) redirect("/login?next=/buyer");
  const journeyId = String(formData.get("journeyId") ?? "");
  const kind = String(formData.get("kind") ?? "");
  const service = serviceByKind(kind);
  const journey = await ownedJourney(journeyId, session.userId);
  if (!journey || !service) redirect("/buyer");
  await prisma.serviceBooking.upsert({
    where: { journeyId_kind: { journeyId, kind } },
    create: {
      journeyId,
      kind,
      providerName: service.providerName,
      status: SERVICE_STATUS.REQUESTED,
    },
    update: {
      providerName: service.providerName,
      status: SERVICE_STATUS.REQUESTED,
      scheduledFor: null,
    },
  });
  revalidatePath(`/buyer/journeys/${journeyId}`);
  revalidatePath("/admin");
}

export async function updateService(formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== ROLES.BUYER) redirect("/login?next=/buyer");
  const bookingId = String(formData.get("bookingId") ?? "");
  const intent = String(formData.get("intent") ?? "");
  const booking = await prisma.serviceBooking.findUnique({ where: { id: bookingId }, include: { journey: true } });
  if (!booking || booking.journey.buyerId !== session.userId) redirect("/buyer");

  if (intent === "schedule") {
    const scheduledFor = String(formData.get("scheduledFor") ?? "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(scheduledFor)) {
      back(booking.journeyId, "Choose a date before marking the service scheduled.");
    }
    await prisma.serviceBooking.update({
      where: { id: bookingId },
      data: { status: SERVICE_STATUS.SCHEDULED, scheduledFor },
    });
  } else if (intent === "complete") {
    await prisma.serviceBooking.update({
      where: { id: bookingId },
      data: { status: SERVICE_STATUS.COMPLETED },
    });
  } else if (intent === "cancel") {
    await prisma.serviceBooking.update({
      where: { id: bookingId },
      data: { status: SERVICE_STATUS.CANCELLED satisfies ServiceStatus },
    });
  } else {
    back(booking.journeyId, "That service update was not recognized.");
  }

  revalidatePath(`/buyer/journeys/${booking.journeyId}`);
  revalidatePath("/admin");
}

export async function updateJourneyMilestone(formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== ROLES.REALTOR) redirect("/login?next=/realtor");
  const journeyId = String(formData.get("journeyId") ?? "");
  const milestone = String(formData.get("milestone") ?? "");
  if (!(JOURNEY_MILESTONES as readonly string[]).includes(milestone)) redirect("/realtor");
  const profile = await prisma.realtorProfile.findUnique({ where: { userId: session.userId } });
  const journey = await prisma.purchaseJourney.findUnique({ where: { id: journeyId } });
  if (!profile || !journey || journey.realtorId !== profile.id) redirect("/realtor");
  if (!canAdvanceMilestone(journey.milestone, milestone)) {
    redirect("/realtor?error=" + encodeURIComponent("Move the file one milestone at a time."));
  }

  const cashbackStatus =
    milestone === "CASHBACK"
      ? journey.cashbackStatus === CASHBACK_STATUS.APPROVED
        ? CASHBACK_STATUS.APPROVED
        : CASHBACK_STATUS.PENDING_BROKER
      : journey.cashbackStatus;

  await prisma.purchaseJourney.update({
    where: { id: journeyId },
    data: { milestone: milestone as JourneyMilestone, cashbackStatus },
  });
  if (milestone === "CLOSING" && journey.id) {
    await prisma.transactionFile.updateMany({
      where: { journeyId, status: "OPEN" },
      data: { status: "CLOSED", closedAt: new Date() },
    });
  }
  revalidatePath("/realtor");
  revalidatePath("/buyer");
  revalidatePath(`/buyer/journeys/${journeyId}`);
}

export async function markCashbackPaid(formData: FormData) {
  const session = await getSession();
  if (!session || (session.role !== ROLES.ADMIN && session.role !== ROLES.REALTOR)) {
    redirect("/login");
  }
  const journeyId = String(formData.get("journeyId") ?? "");
  const journey = await prisma.purchaseJourney.findUnique({
    where: { id: journeyId },
    include: { transaction: true },
  });
  if (!journey) redirect("/admin");
  if (session.role === ROLES.REALTOR) {
    const profile = await prisma.realtorProfile.findUnique({ where: { userId: session.userId } });
    if (!profile || journey.realtorId !== profile.id) redirect("/realtor");
  }
  const gate = canMarkCashbackPaid({
    cashbackStatus: journey.cashbackStatus,
    bbaSignedAt: journey.transaction?.bbaSignedAt ?? null,
    rebateSignedAt: journey.transaction?.rebateSignedAt ?? null,
    brokerRebateApprovedAt: journey.transaction?.brokerRebateApprovedAt ?? null,
    transactionStatus: journey.transaction?.status ?? null,
    closedAt: journey.transaction?.closedAt ?? null,
  });
  if (!gate.ok) {
    redirect((session.role === ROLES.ADMIN ? "/admin" : "/realtor") + "?error=" + encodeURIComponent(gate.error));
  }
  await prisma.purchaseJourney.update({
    where: { id: journeyId },
    data: { milestone: "CASHBACK", cashbackStatus: CASHBACK_STATUS.PAID },
  });
  revalidatePath("/realtor");
  revalidatePath("/admin");
  revalidatePath("/buyer");
  revalidatePath(`/buyer/journeys/${journeyId}`);
}

export async function saveEstimate(formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== ROLES.BUYER) redirect("/login?next=/buyer");
  const journeyId = String(formData.get("journeyId") ?? "");
  const journey = await ownedJourney(journeyId, session.userId);
  if (!journey) redirect("/buyer");
  const price = Number(formData.get("price"));
  const rate = Number(formData.get("rate"));
  try {
    estimateCashback(price, rate);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Check the price and the rate.";
    back(journeyId, message);
  }
  await prisma.purchaseJourney.update({
    where: { id: journeyId },
    data: {
      price: Math.round(price),
      commissionRatePercent: rate,
    },
  });
  revalidatePath(`/buyer/journeys/${journeyId}`);
  redirect(`/buyer/journeys/${journeyId}?saved=1#estimate`);
}
