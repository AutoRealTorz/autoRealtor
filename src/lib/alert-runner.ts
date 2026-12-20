import { appendAudit, AUDIT_EVENT } from "@/lib/audit";
import { detectAlertHits, parseSavedSearchCriteria } from "@/lib/alerts";
import { alertDedupeKey, alertRunDue, parseLastPrices, snapshotPrices } from "@/lib/alerts-schedule";
import { canSendCommercial } from "@/lib/casl";
import { prisma } from "@/lib/db";
import { criteriaToListingQuery, LISTING_SUMMARY_SELECT, listingTextContains } from "@/lib/listings/query";
import { toSummary } from "@/lib/listings/parse";
import { enqueueCommercial } from "@/lib/outbox";
import { renderSavedSearchAlert } from "@/lib/messaging/templates";

export const ALERT_BATCH_SIZE = 20;
export const ALERT_LISTING_CAP = 100;

export type AlertRunResult = {
  delivered: number;
  blocked: number;
  searchCount: number;
  processed: number;
};

export async function runSavedSearchAlertsForUser(input: {
  userId: string;
  previewOnly?: boolean;
  now?: Date;
  actorName?: string;
  actorRole?: string;
}): Promise<AlertRunResult> {
  const now = input.now ?? new Date();
  const previewOnly = Boolean(input.previewOnly);
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: input.userId },
    include: { consents: true },
  });
  const searches = await prisma.savedSearch.findMany({
    where: { userId: input.userId, active: true },
    take: 50,
  });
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
  let processed = 0;

  for (const search of searches) {
    if (!previewOnly && !alertRunDue(search.alertFrequency, search.lastRunAt, now)) {
      continue;
    }
    const outcome = await evaluateSavedSearch({
      search,
      user,
      consents,
      previewOnly,
      now,
    });
    delivered += outcome.delivered;
    blocked += outcome.blocked;
    processed += 1;
  }

  await appendAudit({
    actorId: input.userId,
    actorRole: input.actorRole,
    eventType: AUDIT_EVENT.ALERT_RUN,
    entityType: "User",
    entityId: input.userId,
    summary: previewOnly
      ? `${input.actorName ?? user.name} previewed saved-search alerts.`
      : `${input.actorName ?? user.name} ran saved-search alerts.`,
    payload: { previewOnly, delivered, blocked, searchCount: searches.length },
  });

  return { delivered, blocked, searchCount: searches.length, processed };
}

export async function runDueSavedSearchAlerts(options: { batchSize?: number; now?: Date } = {}) {
  const now = options.now ?? new Date();
  const batchSize = Math.min(50, Math.max(1, options.batchSize ?? ALERT_BATCH_SIZE));
  const searches = await prisma.savedSearch.findMany({
    where: { active: true },
    orderBy: [{ lastRunAt: "asc" }, { createdAt: "asc" }],
    take: batchSize * 3,
    include: { user: { include: { consents: true } } },
  });

  let delivered = 0;
  let blocked = 0;
  let processed = 0;

  for (const search of searches) {
    if (processed >= batchSize) break;
    if (!alertRunDue(search.alertFrequency, search.lastRunAt, now)) continue;
    const consents = search.user.consents.map((consent) => ({
      kind: consent.kind,
      consentType: consent.consentType,
      purpose: consent.purpose,
      expiresAt: consent.expiresAt,
      withdrawnAt: consent.withdrawnAt,
      createdAt: consent.createdAt,
    }));
    const outcome = await evaluateSavedSearch({
      search,
      user: search.user,
      consents,
      previewOnly: false,
      now,
    });
    delivered += outcome.delivered;
    blocked += outcome.blocked;
    processed += 1;
  }

  return { delivered, blocked, processed, scanned: searches.length };
}

async function evaluateSavedSearch(input: {
  search: { id: string; name: string; criteriaJson: string; lastRunAt: Date | null; lastPricesJson: string | null };
  user: { id: string; email: string; phone: string | null; name: string; unsubscribeToken: string };
  consents: {
    kind: string;
    consentType: string;
    purpose: string;
    expiresAt: Date | null;
    withdrawnAt: Date | null;
    createdAt: Date;
  }[];
  previewOnly: boolean;
  now: Date;
}) {
  const criteria = parseSavedSearchCriteria(JSON.parse(input.search.criteriaJson) as unknown);
  const previousPrices = parseLastPrices(input.search.lastPricesJson);
  const rows = await prisma.listing.findMany({
    where: listingWhereFromCriteria(criteria),
    select: LISTING_SUMMARY_SELECT,
    take: ALERT_LISTING_CAP,
    orderBy: { listedAt: "desc" },
  });
  const summaries = rows.map(toSummary);
  const hits = detectAlertHits(summaries, criteria, previousPrices).filter((hit) => {
    if (hit.kind === "PRICE_DROP") return true;
    return previousPrices[hit.listing.id] === undefined;
  });

  let delivered = 0;
  let blocked = 0;
  for (const hit of hits.slice(0, 5)) {
    const allowed = canSendCommercial(input.consents, input.now);
    const kind = input.previewOnly ? "PREVIEW" : hit.kind;
    const dedupeKey = alertDedupeKey(hit.listing.id, kind, hit.listing.price);
    try {
      await prisma.alertHit.create({
        data: {
          savedSearchId: input.search.id,
          listingId: hit.listing.id,
          kind,
          summary: hit.summary,
          delivered: !input.previewOnly && allowed,
          blockedReason: input.previewOnly ? "Preview only" : allowed ? null : "No valid express consent for alerts.",
          dedupeKey,
        },
      });
    } catch {
      continue;
    }
    if (input.previewOnly) continue;
    await enqueueCommercial({
      userId: input.user.id,
      email: input.user.email,
      phone: input.user.phone,
      consents: input.consents,
      now: input.now,
      rendered: renderSavedSearchAlert({
        buyerFirstName: input.user.name.split(" ")[0] ?? input.user.name,
        listingAddress: hit.listing.address,
        preferredTimes: "",
        brokerage: "Keller Williams Select Realty",
        unsubscribeToken: input.user.unsubscribeToken,
        searchName: input.search.name,
        alertSummary: hit.summary,
      }),
    });
    if (allowed) delivered += 1;
    else blocked += 1;
  }

  await prisma.savedSearch.update({
    where: { id: input.search.id },
    data: {
      lastRunAt: input.previewOnly ? input.search.lastRunAt : input.now,
      lastPricesJson: JSON.stringify(snapshotPrices(previousPrices, summaries)),
    },
  });

  return { delivered, blocked };
}

function listingWhereFromCriteria(criteria: ReturnType<typeof parseSavedSearchCriteria>) {
  const query = criteriaToListingQuery(criteria);
  return {
    status: "ACTIVE",
    ...(query.city ? { city: query.city } : {}),
    ...(query.neighbourhood ? { neighbourhood: query.neighbourhood } : {}),
    ...(query.propertyType ? { propertyType: query.propertyType } : {}),
    ...(query.minPrice !== undefined || query.maxPrice !== undefined
      ? {
          price: {
            ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
            ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
          },
        }
      : {}),
    ...(query.minBeds !== undefined ? { beds: { gte: query.minBeds } } : {}),
    ...(query.minBaths !== undefined ? { baths: { gte: query.minBaths } } : {}),
    ...(query.q
      ? {
          OR: [
            { address: listingTextContains(query.q) },
            { neighbourhood: listingTextContains(query.q) },
            { city: listingTextContains(query.q) },
            { fakeMlsNumber: listingTextContains(query.q) },
          ],
        }
      : {}),
  };
}
