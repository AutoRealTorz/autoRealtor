"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ROLES, SHOWING_STATUS, safeNext } from "@/lib/domain";
import { acceptShowing, declineAndAdvance, dispatchShowing } from "@/lib/dispatch";
import { isNeighbourhood } from "@/lib/neighbourhoods";
import { SHOWING_DURATION_MINUTES } from "@/lib/matching";
import { zonedDateTimeToUtc } from "@/lib/time";

function fail(returnTo: string, message: string): never {
  const join = returnTo.includes("?") ? "&" : "?";
  redirect(`${returnTo}${join}error=${encodeURIComponent(message)}`);
}

function refreshShowing(showingId: string) {
  revalidatePath("/buyer");
  revalidatePath("/realtor");
  revalidatePath("/admin");
  revalidatePath(`/showings/${showingId}`);
}

export async function bookShowing(formData: FormData) {
  const session = await getSession();
  const returnTo = safeNext(formData.get("returnTo")) ?? "/listings";
  if (!session) {
    redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  }
  if (session.role !== ROLES.BUYER) {
    fail(returnTo, "Only a buyer account can book a showing.");
  }

  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  let startsAt: Date;
  try {
    startsAt = zonedDateTimeToUtc(date, time);
  } catch {
    fail(returnTo, "Choose a valid date and time.");
  }
  if (startsAt.getTime() <= Date.now()) {
    fail(returnTo, "Choose a time that is still ahead in Halifax.");
  }

  const listingId = String(formData.get("listingId") ?? "");
  let addressLabel = "";
  let neighbourhood = "";
  let city = "Halifax";
  let price = 0;
  let linkedListingId: string | null = null;
  let pastedNotes: string | null = null;

  if (listingId) {
    const listing = await prisma.listing.findUnique({ where: { id: listingId } });
    if (!listing) fail(returnTo, "That sample listing is not in the database.");
    addressLabel = `${listing.address}, ${listing.neighbourhood}`;
    neighbourhood = listing.neighbourhood;
    city = listing.city;
    price = listing.price;
    linkedListingId = listing.id;
  } else {
    const address = String(formData.get("address") ?? "").trim();
    neighbourhood = String(formData.get("neighbourhood") ?? "");
    const priceRaw = String(formData.get("price") ?? "").replace(/[$,\s]/g, "");
    const notes = String(formData.get("notes") ?? "").trim();
    if (address.length < 5 || address.length > 120) fail(returnTo, "Enter the street address.");
    if (!isNeighbourhood(neighbourhood)) fail(returnTo, "Choose a Halifax-area neighbourhood.");
    if (!/^\d+$/.test(priceRaw)) fail(returnTo, "Enter the asking price in whole dollars.");
    price = Number(priceRaw);
    if (price <= 0 || price > 100_000_000) fail(returnTo, "Enter a realistic asking price.");
    addressLabel = `${address}, ${neighbourhood}`;
    pastedNotes = notes.slice(0, 500) || null;
  }

  const showing = await prisma.showing.create({
    data: {
      buyerId: session.userId,
      listingId: linkedListingId,
      addressLabel,
      neighbourhood,
      city,
      price,
      pastedNotes,
      startsAt,
      durationMinutes: SHOWING_DURATION_MINUTES,
      status: SHOWING_STATUS.REQUESTED,
    },
  });

  await dispatchShowing(showing.id);
  refreshShowing(showing.id);
  redirect(`/showings/${showing.id}`);
}

export async function acceptRequest(formData: FormData) {
  const session = await getSession();
  const showingId = String(formData.get("showingId") ?? "");
  if (!session || session.role !== ROLES.REALTOR) redirect("/login?next=/realtor");
  const profile = await prisma.realtorProfile.findUnique({ where: { userId: session.userId } });
  if (!profile) redirect("/realtor");
  const result = await acceptShowing(showingId, profile.id);
  refreshShowing(showingId);
  if (!result.ok) {
    redirect(`/showings/${showingId}?error=${encodeURIComponent(result.error)}`);
  }
  redirect(`/showings/${showingId}`);
}

export async function declineRequest(formData: FormData) {
  const session = await getSession();
  const showingId = String(formData.get("showingId") ?? "");
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 280);
  if (!session || session.role !== ROLES.REALTOR) redirect("/login?next=/realtor");
  const profile = await prisma.realtorProfile.findUnique({ where: { userId: session.userId } });
  if (!profile) redirect("/realtor");
  const result = await declineAndAdvance(showingId, profile.id, reason);
  refreshShowing(showingId);
  if (!result.ok) {
    redirect(`/showings/${showingId}?error=${encodeURIComponent(result.error)}`);
  }
  redirect(`/realtor`);
}

export async function cancelShowing(formData: FormData) {
  const session = await getSession();
  const showingId = String(formData.get("showingId") ?? "");
  if (!session || session.role !== ROLES.BUYER) redirect("/login?next=/buyer");
  const showing = await prisma.showing.findUnique({ where: { id: showingId } });
  if (!showing || showing.buyerId !== session.userId) redirect("/buyer");
  if (showing.status === SHOWING_STATUS.CANCELLED || showing.status === SHOWING_STATUS.COMPLETED) {
    redirect(`/showings/${showingId}`);
  }
  await prisma.showing.update({
    where: { id: showingId },
    data: { status: SHOWING_STATUS.CANCELLED, matchNote: "The buyer cancelled this showing." },
  });
  refreshShowing(showingId);
  redirect(`/showings/${showingId}`);
}

export async function completeShowing(formData: FormData) {
  const session = await getSession();
  const showingId = String(formData.get("showingId") ?? "");
  if (!session || session.role !== ROLES.BUYER) redirect("/login?next=/buyer");
  const showing = await prisma.showing.findUnique({ where: { id: showingId } });
  if (!showing || showing.buyerId !== session.userId) redirect("/buyer");
  if (showing.status !== SHOWING_STATUS.ACCEPTED) redirect(`/showings/${showingId}`);
  await prisma.showing.update({
    where: { id: showingId },
    data: { status: SHOWING_STATUS.COMPLETED },
  });
  refreshShowing(showingId);
  redirect(`/showings/${showingId}`);
}
