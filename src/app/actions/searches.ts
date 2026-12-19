"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { appendAudit, AUDIT_EVENT } from "@/lib/audit";
import { criteriaFromForm, describeCriteria, detectAlertHits, isAlertFrequency, parseSavedSearchCriteria } from "@/lib/alerts";
import { alertDedupeKey, alertRunDue, parseLastPrices, snapshotPrices } from "@/lib/alerts-schedule";
import { consumeRateLimit } from "@/lib/rate-limit";
import { EXPRESS_ALERT_CONSENT_TEXT, canSendCommercial } from "@/lib/casl";
import { prisma } from "@/lib/db";
import { ROLES } from "@/lib/domain";
import { toSummary } from "@/lib/listings/parse";
import { getMessagingAdapter } from "@/lib/messaging/adapter";
import { renderSavedSearchAlert } from "@/lib/messaging/templates";

function buyerOrLogin() {
  return getSession();
}

export async function saveCurrentSearch(formData: FormData) {
  const session = await buyerOrLogin();
  if (!session) redirect("/login?next=/listings");
  if (session.role !== ROLES.BUYER) redirect("/listings");

  const criteria = criteriaFromForm({
    city: String(formData.get("city") ?? ""),
    neighbourhood: String(formData.get("neighbourhood") ?? ""),
    minPrice: String(formData.get("minPrice") ?? ""),
    maxPrice: String(formData.get("maxPrice") ?? ""),
    minBeds: String(formData.get("minBeds") ?? ""),
    minBaths: String(formData.get("minBaths") ?? ""),
    propertyType: String(formData.get("propertyType") ?? ""),
    q: String(formData.get("q") ?? ""),
  });
  const frequencyRaw = String(formData.get("alertFrequency") ?? "DAILY");
  const alertFrequency = isAlertFrequency(frequencyRaw) ? frequencyRaw : "DAILY";
  const name = String(formData.get("name") ?? "").trim() || describeCriteria(criteria);

  const search = await prisma.savedSearch.create({
    data: {
      userId: session.userId,
      name: name.slice(0, 80),
      criteriaJson: JSON.stringify(criteria),
      alertFrequency,
      channel: String(formData.get("channel") ?? "EMAIL") === "SMS" ? "SMS" : "EMAIL",
    },
  });
  await appendAudit({
    actorId: session.userId,
    actorRole: session.role,
    eventType: AUDIT_EVENT.SAVED_SEARCH,
    entityType: "SavedSearch",
    entityId: search.id,
    summary: `${session.name} saved search “${search.name}”.`,
    payload: { criteria, alertFrequency },
  });
  revalidatePath("/buyer/searches");
  revalidatePath("/buyer");
  redirect("/buyer/searches?saved=1");
}

export async function updateSavedSearch(formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== ROLES.BUYER) redirect("/login?next=/buyer/searches");
  const id = String(formData.get("searchId") ?? "");
  const search = await prisma.savedSearch.findUnique({ where: { id } });
  if (!search || search.userId !== session.userId) redirect("/buyer/searches");
  const frequencyRaw = String(formData.get("alertFrequency") ?? search.alertFrequency);
  await prisma.savedSearch.update({
    where: { id },
    data: {
      alertFrequency: isAlertFrequency(frequencyRaw) ? frequencyRaw : search.alertFrequency,
      active: formData.get("active") === "on",
    },
  });
  revalidatePath("/buyer/searches");
}

export async function deleteSavedSearch(formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== ROLES.BUYER) redirect("/login?next=/buyer/searches");
  const id = String(formData.get("searchId") ?? "");
  const search = await prisma.savedSearch.findUnique({ where: { id } });
  if (!search || search.userId !== session.userId) redirect("/buyer/searches");
  await prisma.savedSearch.delete({ where: { id } });
  revalidatePath("/buyer/searches");
}

export async function grantExpressAlertConsent(formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== ROLES.BUYER) redirect("/login?next=/buyer/consent");
  if (formData.get("expressConsent") !== "on") {
    redirect("/buyer/consent?error=" + encodeURIComponent("Tick the express-consent box to opt in. It is never pre-checked."));
  }
  await prisma.consentRecord.create({
    data: {
      userId: session.userId,
      kind: "ALERTS",
      channel: "EMAIL_SMS",
      consentType: "EXPRESS",
      source: "PORTAL",
      purpose: "ALERTS",
      textShown: EXPRESS_ALERT_CONSENT_TEXT,
    },
  });
  await prisma.user.update({
    where: { id: session.userId },
    data: { marketingConsent: true },
  });
  await appendAudit({
    actorId: session.userId,
    actorRole: session.role,
    eventType: AUDIT_EVENT.CASL_CONSENT,
    entityType: "User",
    entityId: session.userId,
    summary: `${session.name} opted in to saved-search alerts and marketing.`,
    payload: { consentType: "EXPRESS", purpose: "ALERTS" },
  });
  revalidatePath("/buyer/consent");
  revalidatePath("/buyer");
  redirect("/buyer/consent?saved=1");
}

export async function unsubscribeCommercial(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const session = await getSession();
  const user = token
    ? await prisma.user.findUnique({ where: { unsubscribeToken: token } })
    : session
      ? await prisma.user.findUnique({ where: { id: session.userId } })
      : null;
  if (!user) redirect("/unsubscribe/invalid");

  const now = new Date();
  await prisma.consentRecord.updateMany({
    where: {
      userId: user.id,
      withdrawnAt: null,
      OR: [{ purpose: "ALERTS" }, { purpose: "MARKETING" }, { kind: "MARKETING" }, { kind: "ALERTS" }],
    },
    data: { withdrawnAt: now },
  });
  await prisma.consentRecord.create({
    data: {
      userId: user.id,
      kind: "UNSUBSCRIBE",
      channel: "WEB",
      consentType: "EXPRESS",
      source: "UNSUBSCRIBE",
      purpose: "ALERTS",
      textShown: "One-click unsubscribe from commercial alerts and marketing.",
      withdrawnAt: now,
    },
  });
  await prisma.user.update({ where: { id: user.id }, data: { marketingConsent: false } });
  await prisma.savedSearch.updateMany({ where: { userId: user.id }, data: { active: false } });
  await appendAudit({
    actorId: user.id,
    actorRole: user.role,
    eventType: AUDIT_EVENT.CASL_UNSUBSCRIBE,
    entityType: "User",
    entityId: user.id,
    summary: `${user.name} unsubscribed from commercial alerts and marketing.`,
    payload: { tokenUsed: Boolean(token) },
  });
  revalidatePath("/buyer/consent");
  redirect(`/unsubscribe/${user.unsubscribeToken}?done=1`);
}

export async function runSavedSearchAlerts(formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== ROLES.BUYER) redirect("/login?next=/buyer/searches");
  const limited = await consumeRateLimit("alertRun", session.userId);
  if (!limited.allowed) {
    redirect("/buyer/searches?error=" + encodeURIComponent("Too many alert runs. Wait a few minutes and try again."));
  }
  const previewOnly = formData.get("preview") === "1";
  const forceQuietHours = formData.get("forceQuietHours") === "1";
  const now = forceQuietHours ? halifaxQuietHourSample() : new Date();

  const [user, searches, listings] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: session.userId }, include: { consents: true } }),
    prisma.savedSearch.findMany({ where: { userId: session.userId, active: true } }),
    prisma.listing.findMany(),
  ]);
  const summaries = listings.map(toSummary);
  const consents = user.consents.map((consent) => ({
    kind: consent.kind,
    consentType: consent.consentType,
    purpose: consent.purpose,
    expiresAt: consent.expiresAt,
    withdrawnAt: consent.withdrawnAt,
    createdAt: consent.createdAt,
  }));

  let delivered = 0;
  let blocked = 0;
  const messenger = getMessagingAdapter();

  for (const search of searches) {
    if (!previewOnly && !alertRunDue(search.alertFrequency, search.lastRunAt, now)) {
      continue;
    }
    const criteria = parseSavedSearchCriteria(JSON.parse(search.criteriaJson) as unknown);
    const previousPrices = parseLastPrices(search.lastPricesJson);
    const hits = detectAlertHits(summaries, criteria, previousPrices).filter((hit) => {
      if (hit.kind === "PRICE_DROP") return true;
      return previousPrices[hit.listing.id] === undefined;
    });
    for (const hit of hits.slice(0, 5)) {
      const allowed = canSendCommercial(consents, now);
      const kind = previewOnly ? "PREVIEW" : hit.kind;
      const dedupeKey = alertDedupeKey(hit.listing.id, kind, hit.listing.price);
      try {
        await prisma.alertHit.create({
          data: {
            savedSearchId: search.id,
            listingId: hit.listing.id,
            kind,
            summary: hit.summary,
            delivered: !previewOnly && allowed,
            blockedReason: previewOnly ? "Preview only" : allowed ? null : "No valid express consent for alerts.",
            dedupeKey,
          },
        });
      } catch {
        continue;
      }
      if (previewOnly) continue;
      const result = await messenger.sendCommercial({
        userId: user.id,
        email: user.email,
        phone: user.phone,
        consents,
        now,
        rendered: renderSavedSearchAlert({
          buyerFirstName: user.name.split(" ")[0] ?? user.name,
          listingAddress: hit.listing.address,
          preferredTimes: "",
          brokerage: "Keller Williams Select Realty",
          unsubscribeToken: user.unsubscribeToken,
          searchName: search.name,
          alertSummary: hit.summary,
        }),
      });
      if (result.sent) delivered += 1;
      else blocked += 1;
    }
    const matched = summaries.filter((listing) => listing.status === "ACTIVE");
    await prisma.savedSearch.update({
      where: { id: search.id },
      data: {
        lastRunAt: previewOnly ? search.lastRunAt : now,
        lastPricesJson: JSON.stringify(snapshotPrices(previousPrices, matched)),
      },
    });
  }

  await appendAudit({
    actorId: session.userId,
    actorRole: session.role,
    eventType: AUDIT_EVENT.ALERT_RUN,
    entityType: "User",
    entityId: session.userId,
    summary: previewOnly
      ? `${session.name} previewed saved-search alerts.`
      : `${session.name} ran saved-search alerts.`,
    payload: { previewOnly, delivered, blocked, searchCount: searches.length },
  });

  revalidatePath("/buyer/searches");
  revalidatePath("/buyer/messages");
  redirect(`/buyer/searches?ran=1&delivered=${delivered}&blocked=${blocked}&preview=${previewOnly ? "1" : "0"}`);
}

function halifaxQuietHourSample(): Date {
  // 10:30 pm Atlantic on a fixed demo instant is awkward; use "now" shifted into quiet hours if needed.
  const now = new Date();
  const sample = new Date(now);
  sample.setUTCHours(3, 30, 0, 0); // 11:30 pm or 12:30 am Atlantic depending on DST; still overnight.
  return sample;
}
