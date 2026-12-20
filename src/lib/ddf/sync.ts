import type { PrismaClient } from "@prisma/client";
import { prisma as defaultPrisma } from "@/lib/db";
import { mapDdfProperty } from "./mapper";
import {
  DDF_SOURCE,
  emptySyncStats,
  type DdfListingProvider,
  type DdfSyncError,
  type DdfSyncOptions,
  type DdfSyncResult,
  type MappedListingWrite,
} from "./types";

const ACTIVE_FEED_STATUSES = new Set(["ACTIVE", "PENDING", "CONDITIONAL"]);

export async function syncDdfListings(options: {
  provider: DdfListingProvider;
  prisma?: PrismaClient;
  dryRun?: boolean;
  province?: string;
  now?: Date;
  pageSize?: number;
}): Promise<DdfSyncResult> {
  const prisma = options.prisma ?? defaultPrisma;
  const dryRun = Boolean(options.dryRun);
  const now = options.now ?? new Date();
  const startedAt = now.toISOString();
  const stats = emptySyncStats();
  const errors: DdfSyncError[] = [];
  const seenKeys = new Set<string>();
  let watermark: string | null = null;

  const run = dryRun
    ? null
    : await prisma.syncRun.create({
        data: {
          source: DDF_SOURCE,
          dryRun: false,
          status: "RUNNING",
        },
      });

  try {
    const since = await lastSuccessfulWatermark(prisma);
    const changedKeys = new Set<string>();

    for await (const page of options.provider.listReplication({ since, pageSize: options.pageSize })) {
      for (const row of page.value) {
        const key = row.ListingKey?.trim();
        if (!key) {
          stats.skipped += 1;
          continue;
        }
        changedKeys.add(key);
        if (row.ModificationTimestamp && (!watermark || row.ModificationTimestamp > watermark)) {
          watermark = row.ModificationTimestamp;
        }
      }
    }

    for await (const page of options.provider.listMasterKeys({ pageSize: options.pageSize })) {
      for (const row of page.value) {
        const key = row.ListingKey?.trim();
        if (key) seenKeys.add(key);
      }
    }

    const localKeys = new Set(
      (
        await prisma.listing.findMany({
          where: { externalSource: DDF_SOURCE, externalKey: { not: null } },
          select: { externalKey: true },
        })
      )
        .map((row) => row.externalKey)
        .filter((key): key is string => Boolean(key)),
    );
    const keysToHydrate = new Set<string>(since ? changedKeys : seenKeys);
    if (since) {
      for (const key of seenKeys) {
        if (!localKeys.has(key)) keysToHydrate.add(key);
      }
    }

    for (const listingKey of keysToHydrate) {
      stats.fetched += 1;
      try {
        const property = await options.provider.getProperty(listingKey);
        if (!property) {
          stats.skipped += 1;
          errors.push({ listingKey, message: "Property record was not found." });
          stats.errors += 1;
          continue;
        }
        if (property.ModificationTimestamp && (!watermark || property.ModificationTimestamp > watermark)) {
          watermark = property.ModificationTimestamp;
        }
        const officeName = property.ListOfficeName?.trim()
          || property.OfficeName?.trim()
          || (property.ListOfficeKey ? await options.provider.getOfficeName(property.ListOfficeKey) : null);
        const existing = await prisma.listing.findUnique({
          where: { externalSource_externalKey: { externalSource: DDF_SOURCE, externalKey: listingKey } },
        });
        const mapped = mapDdfProperty(property, {
          now,
          province: options.province ?? "NS",
          officeName,
          existingSlug: existing?.slug,
        });
        if (!mapped.ok) {
          stats.skipped += 1;
          continue;
        }
        const write = await uniqueMls(prisma, mapped.listing, existing?.id);
        if (!existing) {
          stats.inserted += 1;
          if (!dryRun) {
            await prisma.listing.create({ data: write });
          }
          continue;
        }
        if (listingUnchanged(existing, write)) {
          stats.unchanged += 1;
          if (!dryRun) {
            await prisma.listing.update({
              where: { id: existing.id },
              data: { lastSyncedAt: now, listingBrokerage: write.listingBrokerage, sellerBrokerage: write.sellerBrokerage },
            });
          }
          continue;
        }
        stats.updated += 1;
        if (!dryRun) {
          await prisma.listing.update({
            where: { id: existing.id },
            data: write,
          });
        }
      } catch (error) {
        stats.errors += 1;
        errors.push({
          listingKey,
          message: error instanceof Error ? error.message : "Unknown DDF hydrate error",
        });
      }
    }

    const stale = await prisma.listing.findMany({
      where: {
        externalSource: DDF_SOURCE,
        status: { in: [...ACTIVE_FEED_STATUSES] },
      },
      select: { id: true, externalKey: true, status: true },
    });
    for (const listing of stale) {
      if (listing.externalKey && seenKeys.has(listing.externalKey)) continue;
      stats.deactivated += 1;
      if (!dryRun) {
        await prisma.listing.update({
          where: { id: listing.id },
          data: { status: "INACTIVE", lastSyncedAt: now },
        });
      }
    }

    const finishedAt = new Date().toISOString();
    if (run) {
      await prisma.syncRun.update({
        where: { id: run.id },
        data: {
          finishedAt: new Date(finishedAt),
          status: stats.errors > 0 ? "COMPLETED_WITH_ERRORS" : "COMPLETED",
          inserted: stats.inserted,
          updated: stats.updated,
          deactivated: stats.deactivated,
          skipped: stats.skipped,
          errors: stats.errors,
          errorSummary: errors[0]?.message ?? null,
          watermark,
          statsJson: JSON.stringify(stats),
        },
      });
    }

    return {
      ok: stats.errors === 0,
      dryRun,
      provider: options.provider.id,
      skippedRun: false,
      stats,
      errors,
      watermark,
      startedAt,
      finishedAt,
      runId: run?.id ?? null,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "DDF sync failed";
    stats.errors += 1;
    errors.push({ message });
    if (run) {
      await prisma.syncRun.update({
        where: { id: run.id },
        data: {
          finishedAt: new Date(),
          status: "FAILED",
          inserted: stats.inserted,
          updated: stats.updated,
          deactivated: stats.deactivated,
          skipped: stats.skipped,
          errors: stats.errors,
          errorSummary: message,
          statsJson: JSON.stringify(stats),
        },
      });
    }
    return {
      ok: false,
      dryRun,
      provider: options.provider.id,
      skippedRun: false,
      reason: message,
      stats,
      errors,
      watermark,
      startedAt,
      finishedAt: new Date().toISOString(),
      runId: run?.id ?? null,
    };
  }
}

export function skippedSyncResult(reason: string, dryRun = false): DdfSyncResult {
  const now = new Date().toISOString();
  return {
    ok: true,
    dryRun,
    provider: "none",
    skippedRun: true,
    reason,
    stats: emptySyncStats(),
    errors: [],
    watermark: null,
    startedAt: now,
    finishedAt: now,
    runId: null,
  };
}

async function lastSuccessfulWatermark(prisma: PrismaClient): Promise<Date | null> {
  const last = await prisma.syncRun.findFirst({
    where: { source: DDF_SOURCE, dryRun: false, status: { in: ["COMPLETED", "COMPLETED_WITH_ERRORS"] }, watermark: { not: null } },
    orderBy: { startedAt: "desc" },
  });
  if (!last?.watermark) return null;
  const date = new Date(last.watermark);
  return Number.isNaN(date.getTime()) ? null : date;
}

async function uniqueMls(
  prisma: PrismaClient,
  listing: MappedListingWrite,
  existingId?: string,
): Promise<MappedListingWrite> {
  const clash = await prisma.listing.findUnique({ where: { fakeMlsNumber: listing.fakeMlsNumber } });
  if (!clash || clash.id === existingId) return listing;
  return { ...listing, fakeMlsNumber: `${listing.fakeMlsNumber}-${listing.externalKey}` };
}

function listingUnchanged(
  existing: {
    price: number;
    status: string;
    description: string;
    photosJson: string;
    address: string;
    beds: number;
    baths: number;
    sqft: number;
    externalModifiedAt: Date | null;
  },
  write: MappedListingWrite,
): boolean {
  if (existing.externalModifiedAt && write.externalModifiedAt) {
    return existing.externalModifiedAt.getTime() === write.externalModifiedAt.getTime()
      && existing.price === write.price
      && existing.status === write.status;
  }
  return (
    existing.price === write.price &&
    existing.status === write.status &&
    existing.description === write.description &&
    existing.photosJson === write.photosJson &&
    existing.address === write.address &&
    existing.beds === write.beds &&
    existing.baths === write.baths &&
    existing.sqft === write.sqft
  );
}

export type { DdfSyncOptions };
