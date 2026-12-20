"use server";

import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { getSession, hashPassword } from "@/lib/auth";
import { displayName, parseGuestContact } from "@/lib/accounts";
import { issueClaimToken, claimUrl } from "@/lib/account-claim";
import { appendAudit, AUDIT_EVENT } from "@/lib/audit";
import { EXPRESS_ALERT_CONSENT_TEXT, IMPLIED_INQUIRY_CONSENT_TEXT, impliedInquiryExpiry } from "@/lib/casl";
import { WWREI_TEXT } from "@/lib/copy";
import { prisma } from "@/lib/db";
import { isDemoModeEnabled } from "@/lib/demo-mode";
import { ROLES, SHOWING_STATUS, isClaimedShowing, safeNext } from "@/lib/domain";
import {
  acceptShowing,
  claimOpenShowing,
  confirmShowingSlot,
  declineAndAdvance,
  dispatchShowing,
  processExpiredOffers,
  releaseShowingSlots,
  timeoutAndEscalate,
} from "@/lib/dispatch";
import { containsControlChars } from "@/lib/input-safety";
import { pastedListingAddressError } from "@/lib/url-safety";
import { enqueueTransactional } from "@/lib/outbox";
import {
  renderAccountCreated,
  renderFallbackQueued,
  renderOfferEscalated,
  renderRealtorAccepted,
  renderShowingCancelled,
  renderShowingConfirmed,
  renderShowingRequested,
} from "@/lib/messaging/templates";
import { isNeighbourhood } from "@/lib/neighbourhoods";
import { SHOWING_DURATION_MINUTES } from "@/lib/matching";
import { isPhoneVerificationRequired } from "@/lib/messaging/twilio";
import { verifyPhoneProof } from "@/lib/phone-otp";
import { normalizePhoneE164, phonesMatch } from "@/lib/phone";
import { clientIdentity, consumeRateLimit, honeypotTripped, verifyBotCheck } from "@/lib/rate-limit";
import { canSimulateOfferTimeout, timeoutForceAllowed } from "@/lib/showing-auth";
import { newUnsubscribeToken } from "@/lib/tokens";
import { formatHalifax, zonedDateTimeToUtc } from "@/lib/time";

function fail(returnTo: string, message: string): never {
  const join = returnTo.includes("?") ? "&" : "?";
  redirect(`${returnTo}${join}error=${encodeURIComponent(message)}`);
}

function refreshShowing(showingId: string) {
  revalidatePath("/buyer");
  revalidatePath("/buyer/messages");
  revalidatePath("/agent");
  revalidatePath("/admin");
  revalidatePath(`/showings/${showingId}`);
}

function parsePreferred(formData: FormData): { startsAt: Date; windows: { date: string; time: string }[] } {
  const windows: { date: string; time: string }[] = [];
  for (const index of [1, 2, 3]) {
    const date = String(formData.get(`date${index}`) ?? formData.get(index === 1 ? "date" : "") ?? "");
    const time = String(formData.get(`time${index}`) ?? formData.get(index === 1 ? "time" : "") ?? "");
    if (!date || !time) continue;
    windows.push({ date, time });
  }
  if (windows.length === 0) {
    throw new Error("Choose at least one preferred date and time.");
  }
  const startsAt = zonedDateTimeToUtc(windows[0].date, windows[0].time);
  return { startsAt, windows };
}

function isUniqueConflict(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

async function redirectSafeShowingReplay(buyerId: string, formData: FormData, returnTo: string): Promise<never> {
  const session = await getSession();
  if (session?.userId === buyerId) redirect("/buyer?requested=1");
  if (session) fail(returnTo, "The showing request could not be sent.");
  const submittedEmail = String(formData.get("email") ?? "").trim().toLowerCase();
  const buyer = await prisma.user.findUnique({ where: { id: buyerId } });
  if (!buyer || buyer.email !== submittedEmail) {
    fail(returnTo, "The showing request could not be sent.");
  }
  redirect("/claim/sent?replay=1");
}

async function ensureBuyer(formData: FormData, returnTo: string) {
  const session = await getSession();
  if (session) {
    if (session.role !== ROLES.BUYER) fail(returnTo, "Only a buyer account can book a showing.");
    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user) fail(returnTo, "Sign in again to request a showing.");
    return { user, created: false, claimToken: null as string | null };
  }

  const parsed = parseGuestContact({
    firstName: String(formData.get("firstName") ?? ""),
    lastName: String(formData.get("lastName") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
  });
  if (!parsed.ok) fail(returnTo, parsed.error);

  const existing = await prisma.user.findUnique({ where: { email: parsed.contact.email } });
  if (existing?.emailVerifiedAt) {
    fail(returnTo, "If you already have an account, sign in to send this request.");
  }
  if (existing && !existing.emailVerifiedAt) {
    const claimToken = await issueClaimToken(existing.id);
    return { user: existing, created: true, claimToken };
  }

  const marketingConsent = formData.get("marketingConsent") === "on";
  try {
    const user = await prisma.user.create({
      data: {
        name: displayName(parsed.contact),
        email: parsed.contact.email,
        phone: normalizePhoneE164(parsed.contact.phone) ?? parsed.contact.phone,
        passwordHash: await hashPassword(randomBytes(24).toString("hex")),
        role: "BUYER",
        marketingConsent,
        unsubscribeToken: newUnsubscribeToken(),
        emailVerifiedAt: null,
      },
    });
    await prisma.consentRecord.create({
      data: {
        userId: user.id,
        kind: "WWREI",
        channel: "WEB",
        consentType: "EXPRESS",
        source: "SHOWING_INQUIRY",
        purpose: "AGENCY",
        textShown: WWREI_TEXT,
      },
    });
    if (marketingConsent) {
      await prisma.consentRecord.create({
        data: {
          userId: user.id,
          kind: "MARKETING",
          channel: "EMAIL_SMS",
          consentType: "EXPRESS",
          source: "SHOWING_INQUIRY",
          purpose: "ALERTS",
          textShown: EXPRESS_ALERT_CONSENT_TEXT,
        },
      });
      await appendAudit({
        actorId: user.id,
        actorRole: "BUYER",
        eventType: AUDIT_EVENT.CASL_CONSENT,
        entityType: "User",
        entityId: user.id,
        summary: `${user.name} gave express consent for alerts and marketing.`,
        payload: { consentType: "EXPRESS", purpose: "ALERTS" },
      });
    }
    const claimToken = await issueClaimToken(user.id);
    return { user, created: true, claimToken };
  } catch (error) {
    if (isUniqueConflict(error)) {
      fail(returnTo, "If you already have an account, sign in to send this request.");
    }
    throw error;
  }
}

export async function bookShowing(formData: FormData) {
  const returnTo = safeNext(formData.get("returnTo")) ?? "/listings";
  if (honeypotTripped(formData) || !(await verifyBotCheck(formData))) {
    fail(returnTo, "The showing request could not be sent.");
  }

  const headerList = await headers();
  const limited = await consumeRateLimit("bookShowing", clientIdentity(headerList));
  if (!limited.allowed) {
    fail(returnTo, "Too many showing requests. Wait a few minutes and try again.");
  }

  if (formData.get("wwrei") !== "on") {
    fail(returnTo, "Acknowledge the Working With the Real Estate Industry disclosure to request a showing.");
  }

  let startsAt: Date;
  let windows: { date: string; time: string }[];
  try {
    ({ startsAt, windows } = parsePreferred(formData));
  } catch (error) {
    fail(returnTo, error instanceof Error ? error.message : "Choose a valid date and time.");
  }
  if (startsAt.getTime() <= Date.now()) {
    fail(returnTo, "Choose a time that is still ahead in Halifax.");
  }

  const listingId = String(formData.get("listingId") ?? "");
  const listingSlug = String(formData.get("listingSlug") ?? "");
  let addressLabel = "";
  let neighbourhood = "";
  let city = "Halifax";
  let price = 0;
  let linkedListingId: string | null = null;
  let pastedNotes: string | null = null;

  if (listingId || listingSlug) {
    const listing =
      (listingId ? await prisma.listing.findUnique({ where: { id: listingId } }) : null) ??
      (listingSlug ? await prisma.listing.findUnique({ where: { slug: listingSlug } }) : null);
    if (!listing) fail(returnTo, "That sample listing is not in the database.");
    if (listing.status !== "ACTIVE") {
      fail(returnTo, "This listing is not available for showings.");
    }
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
    if (containsControlChars(address) || containsControlChars(notes) || containsControlChars(neighbourhood)) {
      fail(returnTo, "Address and notes cannot contain control characters.");
    }
    if (address.length < 5 || address.length > 120) fail(returnTo, "Enter the street address.");
    const pastedUrlError = pastedListingAddressError(address);
    if (pastedUrlError) fail(returnTo, pastedUrlError);
    if (!isNeighbourhood(neighbourhood)) fail(returnTo, "Choose a Halifax-area neighbourhood.");
    if (!/^\d+$/.test(priceRaw)) fail(returnTo, "Enter the asking price in whole dollars.");
    price = Number(priceRaw);
    if (price <= 0 || price > 100_000_000) fail(returnTo, "Enter a realistic asking price.");
    addressLabel = `${address}, ${neighbourhood}`;
    pastedNotes = notes.slice(0, 500) || null;
  }

  const idempotencyKey = String(formData.get("idempotencyKey") ?? "").trim().slice(0, 80) || null;
  if (idempotencyKey) {
    const replay = await prisma.showing.findUnique({ where: { idempotencyKey } });
    if (replay) {
      await redirectSafeShowingReplay(replay.buyerId, formData, returnTo);
    }
  }

  const { user, created, claimToken } = await ensureBuyer(formData, returnTo);

  const submittedPhone = String(formData.get("phone") ?? user.phone ?? "").trim();
  const normalizedPhone = submittedPhone ? normalizePhoneE164(submittedPhone) : null;
  const alreadyVerified = Boolean(user.phoneVerifiedAt && normalizedPhone && phonesMatch(user.phone, normalizedPhone));
  if (isPhoneVerificationRequired() && !alreadyVerified) {
    const proof = String(formData.get("phoneProof") ?? "");
    if (!normalizedPhone || !verifyPhoneProof(proof, normalizedPhone)) {
      fail(returnTo, "Verify your mobile number with the 6-digit SMS code before requesting a showing.");
    }
    await prisma.user.update({
      where: { id: user.id },
      data: { phone: normalizedPhone, phoneVerifiedAt: new Date() },
    });
  } else if (normalizedPhone && !phonesMatch(user.phone, normalizedPhone)) {
    await prisma.user.update({
      where: { id: user.id },
      data: { phone: normalizedPhone },
    });
  }

  if (linkedListingId) {
    const open = await prisma.showing.findFirst({
      where: {
        buyerId: user.id,
        listingId: linkedListingId,
        status: {
          in: [
            SHOWING_STATUS.REQUESTED,
            SHOWING_STATUS.MATCHED,
            SHOWING_STATUS.ACCEPTED,
            SHOWING_STATUS.CLAIMED,
            SHOWING_STATUS.BOOKED_IN_SHOWINGTIME,
            SHOWING_STATUS.CONFIRMED,
            SHOWING_STATUS.FALLBACK,
          ],
        },
      },
    });
    if (open) fail(returnTo, "You already have an open showing request for this home.");
  }

  let showing;
  try {
    showing = await prisma.$transaction(async (tx) => {
      const createdShowing = await tx.showing.create({
        data: {
          buyerId: user.id,
          listingId: linkedListingId,
          addressLabel,
          neighbourhood,
          city,
          price,
          pastedNotes,
          startsAt,
          durationMinutes: SHOWING_DURATION_MINUTES,
          status: SHOWING_STATUS.REQUESTED,
          preferredJson: JSON.stringify(windows),
          idempotencyKey,
        },
      });
      await tx.consentRecord.create({
        data: {
          userId: user.id,
          kind: "INQUIRY",
          channel: "EMAIL_SMS",
          consentType: "IMPLIED",
          source: "SHOWING_INQUIRY",
          purpose: "INQUIRY",
          textShown: IMPLIED_INQUIRY_CONSENT_TEXT,
          expiresAt: impliedInquiryExpiry(),
        },
      });
      return createdShowing;
    });
  } catch (error) {
    if (isUniqueConflict(error) && idempotencyKey) {
      const replay = await prisma.showing.findUnique({ where: { idempotencyKey } });
      if (replay) {
        await redirectSafeShowingReplay(replay.buyerId, formData, returnTo);
      }
      redirect("/claim/sent?replay=1");
    }
    throw error;
  }

  await appendAudit({
    actorId: user.id,
    actorRole: user.role,
    eventType: AUDIT_EVENT.SHOWING_REQUESTED,
    entityType: "Showing",
    entityId: showing.id,
    summary: `${user.name} requested a showing for ${addressLabel}.`,
    payload: { listingId: linkedListingId, startsAt: startsAt.toISOString() },
  });
  await appendAudit({
    actorId: user.id,
    actorRole: user.role,
    eventType: AUDIT_EVENT.CASL_CONSENT,
    entityType: "User",
    entityId: user.id,
    summary: `Six-month implied CASL consent recorded for the showing inquiry.`,
    payload: { consentType: "IMPLIED", purpose: "INQUIRY", expiresInMonths: 6 },
  });

  await dispatchShowing(showing.id);

  const first = user.name.split(" ")[0] ?? user.name;
  const preferredTimes = windows.map((window) => `${window.date} ${window.time}`).join("; ");
  const vars = {
    buyerFirstName: first,
    listingAddress: addressLabel,
    preferredTimes,
    brokerage: "Keller Williams Select Realty",
    claimUrl: claimToken ? claimUrl(claimToken) : undefined,
  };
  if (created && claimToken) {
    await enqueueTransactional({
      userId: user.id,
      showingId: showing.id,
      email: user.email,
      phone: normalizedPhone ?? user.phone,
      rendered: renderAccountCreated(vars),
    });
  }
  await enqueueTransactional({
    userId: user.id,
    showingId: showing.id,
    email: user.email,
    phone: normalizedPhone ?? user.phone,
    rendered: renderShowingRequested(vars),
  });

  refreshShowing(showing.id);
  if (created) {
    const demo = isDemoModeEnabled() && claimToken ? `&claim=${encodeURIComponent(claimToken)}` : "";
    redirect(`/claim/sent?requested=1${demo}`);
  }
  redirect(`/buyer?requested=1`);
}

export async function acceptRequest(formData: FormData) {
  const session = await getSession();
  const showingId = String(formData.get("showingId") ?? "");
  if (!session || session.role !== ROLES.REALTOR) redirect("/login?next=/agent");
  const profile = await prisma.realtorProfile.findUnique({ where: { userId: session.userId }, include: { user: true } });
  if (!profile) redirect("/agent");
  const result = await acceptShowing(showingId, profile.id);
  refreshShowing(showingId);
  if (!result.ok) {
    redirect(`/showings/${showingId}?error=${encodeURIComponent(result.error)}`);
  }

  const showing = await prisma.showing.findUnique({
    where: { id: showingId },
    include: { buyer: true },
  });
  if (showing) {
    await enqueueTransactional({
      userId: showing.buyerId,
      showingId: showing.id,
      email: showing.buyer.email,
      phone: showing.buyer.phone,
      rendered: renderRealtorAccepted({
        buyerFirstName: showing.buyer.name.split(" ")[0] ?? showing.buyer.name,
        listingAddress: showing.addressLabel,
        preferredTimes: formatHalifax(showing.startsAt),
        realtorName: profile.user.name,
        brokerage: profile.brokerage,
      }),
    });
  }
  redirect(`/showings/${showingId}`);
}

export async function confirmShowing(formData: FormData) {
  const session = await getSession();
  const showingId = String(formData.get("showingId") ?? "");
  if (!session || session.role !== ROLES.REALTOR) redirect("/login?next=/agent");
  const profile = await prisma.realtorProfile.findUnique({ where: { userId: session.userId }, include: { user: true } });
  if (!profile) redirect("/agent");

  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  let startsAt: Date;
  try {
    startsAt = zonedDateTimeToUtc(date, time);
  } catch {
    redirect(`/showings/${showingId}?error=${encodeURIComponent("Choose a valid confirmation time.")}`);
  }

  const showing = await prisma.showing.findUnique({
    where: { id: showingId },
    include: { buyer: true },
  });
  if (!showing || showing.realtorId !== profile.id) {
    redirect(`/showings/${showingId}?error=${encodeURIComponent("This showing is not assigned to you.")}`);
  }
  if (!isClaimedShowing(showing.status) && showing.status !== SHOWING_STATUS.CONFIRMED) {
    redirect(`/showings/${showingId}?error=${encodeURIComponent("Claim the showing before confirming a time.")}`);
  }

  const confirmed = await confirmShowingSlot({
    showingId,
    realtorId: profile.id,
    startsAt,
    matchNote: `${profile.user.name} confirmed ${formatHalifax(startsAt)} with the listing side in this demo.`,
  });
  if (!confirmed.ok) {
    redirect(`/showings/${showingId}?error=${encodeURIComponent(confirmed.error)}`);
  }

  await enqueueTransactional({
    userId: showing.buyerId,
    showingId: showing.id,
    email: showing.buyer.email,
    phone: showing.buyer.phone,
    rendered: renderShowingConfirmed({
      buyerFirstName: showing.buyer.name.split(" ")[0] ?? showing.buyer.name,
      listingAddress: showing.addressLabel,
      preferredTimes: formatHalifax(startsAt),
      confirmedTime: formatHalifax(startsAt),
      realtorName: profile.user.name,
      brokerage: profile.brokerage,
    }),
  });

  refreshShowing(showingId);
  redirect(`/showings/${showingId}`);
}

export async function claimUnmatched(formData: FormData) {
  const session = await getSession();
  const showingId = String(formData.get("showingId") ?? "");
  if (!session || session.role !== ROLES.REALTOR) redirect("/login?next=/agent");
  const profile = await prisma.realtorProfile.findUnique({
    where: { userId: session.userId },
    include: { user: true, areas: true },
  });
  if (!profile) redirect("/agent");
  const showing = await prisma.showing.findUnique({ where: { id: showingId } });
  if (!showing || (showing.status !== SHOWING_STATUS.UNMATCHED && showing.status !== SHOWING_STATUS.FALLBACK)) {
    redirect(`/agent?error=${encodeURIComponent("That request is no longer open to claim.")}`);
  }
  const covers = profile.areas.some((area) => area.neighbourhood === showing.neighbourhood);
  if (!covers || !profile.active) {
    redirect(`/agent?error=${encodeURIComponent("You do not cover that neighbourhood.")}`);
  }

  const claimed = await claimOpenShowing({
    showingId,
    realtorId: profile.id,
    realtorName: profile.user.name,
    note: `${profile.user.name} claimed this request from the dispatch board.`,
  });
  refreshShowing(showingId);
  if (!claimed.ok) {
    redirect(`/agent?error=${encodeURIComponent(claimed.error)}`);
  }
  redirect(`/showings/${showingId}`);
}

export async function declineRequest(formData: FormData) {
  const session = await getSession();
  const showingId = String(formData.get("showingId") ?? "");
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 280);
  if (!session || session.role !== ROLES.REALTOR) redirect("/login?next=/agent");
  const profile = await prisma.realtorProfile.findUnique({ where: { userId: session.userId } });
  if (!profile) redirect("/agent");
  const result = await declineAndAdvance(showingId, profile.id, reason);
  refreshShowing(showingId);
  if (!result.ok) {
    redirect(`/showings/${showingId}?error=${encodeURIComponent(result.error)}`);
  }
  redirect(`/agent`);
}

export async function cancelShowing(formData: FormData) {
  const session = await getSession();
  const showingId = String(formData.get("showingId") ?? "");
  if (!session || session.role !== ROLES.BUYER) redirect("/login?next=/buyer");
  const showing = await prisma.showing.findUnique({
    where: { id: showingId },
    include: { realtor: { include: { user: true } } },
  });
  if (!showing || showing.buyerId !== session.userId) redirect("/buyer");
  if (showing.status === SHOWING_STATUS.CANCELLED || showing.status === SHOWING_STATUS.COMPLETED) {
    redirect(`/showings/${showingId}`);
  }
  const wasConfirmed = showing.status === SHOWING_STATUS.CONFIRMED || isClaimedShowing(showing.status);
  await prisma.showing.update({
    where: { id: showingId },
    data: { status: SHOWING_STATUS.CANCELLED, matchNote: "The buyer cancelled this showing." },
  });
  await releaseShowingSlots(showingId);
  if (wasConfirmed && showing.realtor) {
    await enqueueTransactional({
      userId: showing.realtor.user.id,
      showingId: showing.id,
      email: showing.realtor.user.email,
      phone: showing.realtor.user.phone,
      rendered: renderShowingCancelled({
        buyerFirstName: showing.realtor.user.name.split(" ")[0] ?? showing.realtor.user.name,
        listingAddress: showing.addressLabel,
        preferredTimes: formatHalifax(showing.startsAt),
        realtorName: showing.realtor.user.name,
        brokerage: showing.realtor.brokerage,
      }),
    });
  }
  refreshShowing(showingId);
  redirect(`/showings/${showingId}`);
}

export async function completeShowing(formData: FormData) {
  const session = await getSession();
  const showingId = String(formData.get("showingId") ?? "");
  if (!session || session.role !== ROLES.BUYER) redirect("/login?next=/buyer");
  const showing = await prisma.showing.findUnique({ where: { id: showingId } });
  if (!showing || showing.buyerId !== session.userId) redirect("/buyer");
  if (!isClaimedShowing(showing.status)) {
    redirect(`/showings/${showingId}`);
  }
  await prisma.showing.update({
    where: { id: showingId },
    data: { status: SHOWING_STATUS.COMPLETED },
  });
  await releaseShowingSlots(showingId);
  refreshShowing(showingId);
  redirect(`/showings/${showingId}`);
}

export async function markBookedInShowingTime(formData: FormData) {
  const session = await getSession();
  const showingId = String(formData.get("showingId") ?? "");
  if (!session || session.role !== ROLES.REALTOR) redirect("/login?next=/agent");
  const profile = await prisma.realtorProfile.findUnique({ where: { userId: session.userId }, include: { user: true } });
  if (!profile) redirect("/agent");
  const showing = await prisma.showing.findUnique({ where: { id: showingId } });
  if (!showing || showing.realtorId !== profile.id) {
    redirect(`/showings/${showingId}?error=${encodeURIComponent("This showing is not assigned to you.")}`);
  }
  if (showing.status !== SHOWING_STATUS.CLAIMED && showing.status !== SHOWING_STATUS.ACCEPTED) {
    redirect(`/showings/${showingId}?error=${encodeURIComponent("Claim the showing before marking it booked in ShowingTime.")}`);
  }
  await prisma.showing.update({
    where: { id: showingId },
    data: {
      status: SHOWING_STATUS.BOOKED_IN_SHOWINGTIME,
      bookedInShowingTimeAt: new Date(),
      matchNote: `${profile.user.name} marked this showing booked in ShowingTime. Confirmation is still recorded in Gondova.`,
    },
  });
  await appendAudit({
    actorId: session.userId,
    actorRole: session.role,
    eventType: AUDIT_EVENT.SHOWINGTIME_BOOKED,
    entityType: "Showing",
    entityId: showingId,
    summary: `${profile.user.name} marked ${showing.addressLabel} booked in ShowingTime.`,
    payload: { realtorId: profile.id },
  });
  refreshShowing(showingId);
  redirect(`/showings/${showingId}`);
}

export async function simulateOfferTimeout(formData: FormData) {
  const session = await getSession();
  const showingId = String(formData.get("showingId") ?? "");
  if (!session) redirect("/login");

  const showing = await prisma.showing.findUnique({ where: { id: showingId } });
  if (!showing) redirect("/");

  const profile =
    session.role === ROLES.REALTOR
      ? await prisma.realtorProfile.findUnique({ where: { userId: session.userId } })
      : null;
  if (
    !canSimulateOfferTimeout(
      { userId: session.userId, role: session.role, realtorProfileId: profile?.id ?? null },
      showing,
    )
  ) {
    redirect(`/showings/${showingId}?error=${encodeURIComponent("You cannot escalate this showing.")}`);
  }

  const result = await timeoutAndEscalate(showingId, { force: timeoutForceAllowed({ userId: session.userId, role: session.role }) });
  refreshShowing(showingId);
  if (!result.ok) {
    redirect(`/showings/${showingId}?error=${encodeURIComponent(result.error)}`);
  }
  const updated = await prisma.showing.findUnique({ where: { id: showingId }, include: { buyer: true } });
  if (updated) {
    const vars = {
      buyerFirstName: updated.buyer.name.split(" ")[0] ?? updated.buyer.name,
      listingAddress: updated.addressLabel,
      preferredTimes: formatHalifax(updated.startsAt),
      brokerage: "Keller Williams Select Realty",
    };
    await enqueueTransactional({
      userId: updated.buyerId,
      showingId: updated.id,
      email: updated.buyer.email,
      phone: updated.buyer.phone,
      rendered: updated.status === SHOWING_STATUS.FALLBACK ? renderFallbackQueued(vars) : renderOfferEscalated(vars),
    });
  }
  redirect(`/showings/${showingId}`);
}

export async function runExpiredOffers() {
  const session = await getSession();
  if (!session || session.role !== ROLES.ADMIN) redirect("/login?next=/admin");
  await processExpiredOffers();
  revalidatePath("/admin");
  revalidatePath("/agent");
  redirect("/admin?expired=1");
}

export async function assignFallbackShowing(formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== ROLES.ADMIN) redirect("/login?next=/admin");
  const showingId = String(formData.get("showingId") ?? "");
  const realtorId = String(formData.get("realtorId") ?? "");
  const realtor = await prisma.realtorProfile.findUnique({ where: { id: realtorId }, include: { user: true } });
  if (!realtor) {
    redirect("/admin?error=" + encodeURIComponent("That fallback assignment is no longer available."));
  }
  const assigned = await claimOpenShowing({
    showingId,
    realtorId: realtor.id,
    realtorName: realtor.user.name,
    note: `${realtor.user.name} was assigned from the broker fallback queue.`,
    allowedStatuses: [SHOWING_STATUS.FALLBACK],
  });
  if (!assigned.ok) {
    redirect("/admin?error=" + encodeURIComponent(assigned.error));
  }
  await appendAudit({
    actorId: session.userId,
    actorRole: session.role,
    eventType: AUDIT_EVENT.DISPATCH_OFFER,
    entityType: "Showing",
    entityId: showingId,
    summary: `Broker assigned fallback showing ${assigned.showing.addressLabel} to ${realtor.user.name}.`,
    payload: { realtorId: realtor.id },
  });
  refreshShowing(showingId);
  redirect("/admin");
}
