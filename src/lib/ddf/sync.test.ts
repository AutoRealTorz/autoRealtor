import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { FixtureDdfProvider, loadDdfFixture } from "./fixture-provider";
import { syncDdfListings } from "./sync";
import { DDF_SOURCE } from "./types";

const prisma = new PrismaClient();
const fixture = loadDdfFixture();

async function cleanup() {
  await prisma.listing.deleteMany({ where: { externalSource: DDF_SOURCE } });
  await prisma.syncRun.deleteMany({ where: { source: DDF_SOURCE } });
}

describe("DDF sync engine", () => {
  beforeAll(async () => {
    await cleanup();
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  it("does not write listings during a dry run", async () => {
    const provider = new FixtureDdfProvider(fixture);
    const result = await syncDdfListings({
      provider,
      prisma,
      dryRun: true,
      now: new Date("2026-12-20T12:00:00.000Z"),
    });
    expect(result.dryRun).toBe(true);
    expect(result.stats.inserted).toBeGreaterThan(0);
    expect(result.stats.skipped).toBeGreaterThan(0);
    const count = await prisma.listing.count({ where: { externalSource: DDF_SOURCE } });
    expect(count).toBe(0);
    const runs = await prisma.syncRun.count({ where: { source: DDF_SOURCE } });
    expect(runs).toBe(0);
  });

  it("upserts fixture listings idempotently and leaves sample listings untouched", async () => {
    const sampleCount = await prisma.listing.count({ where: { source: "sample-idx" } });
    const provider = new FixtureDdfProvider(fixture);
    const first = await syncDdfListings({
      provider,
      prisma,
      now: new Date("2026-12-20T12:00:00.000Z"),
    });
    expect(first.ok).toBe(true);
    expect(first.stats.inserted).toBe(5);
    expect(first.stats.skipped).toBe(2);

    const stored = await prisma.listing.findUnique({
      where: { externalSource_externalKey: { externalSource: DDF_SOURCE, externalKey: "NS-FIX-1001" } },
    });
    expect(stored?.sellerBrokerage).toBe("Keller Williams Select Realty");
    expect(stored?.status).toBe("ACTIVE");
    expect(stored?.city).toBe("Halifax");

    const second = await syncDdfListings({
      provider,
      prisma,
      now: new Date("2026-12-20T13:00:00.000Z"),
    });
    expect(second.stats.inserted).toBe(0);
    expect(second.stats.updated).toBe(0);
    const after = await prisma.listing.count({ where: { externalSource: DDF_SOURCE } });
    expect(after).toBe(5);
    expect(await prisma.listing.count({ where: { source: "sample-idx" } })).toBe(sampleCount);
  });

  it("updates a changed listing and deactivates a listing that left the feed", async () => {
    const remaining = fixture.properties
      .filter((row) => row.ListingKey !== "NS-FIX-1002")
      .map((row) =>
        row.ListingKey === "NS-FIX-1001"
          ? { ...row, ListPrice: 675000, ModificationTimestamp: "2026-12-20T14:00:00.000Z" }
          : row,
      );
    const provider = new FixtureDdfProvider({ ...fixture, properties: remaining });
    const result = await syncDdfListings({
      provider,
      prisma,
      now: new Date("2026-12-20T15:00:00.000Z"),
    });
    expect(result.stats.updated).toBeGreaterThanOrEqual(1);
    expect(result.stats.deactivated).toBe(1);

    const updated = await prisma.listing.findUnique({
      where: { externalSource_externalKey: { externalSource: DDF_SOURCE, externalKey: "NS-FIX-1001" } },
    });
    expect(updated?.price).toBe(675000);

    const removed = await prisma.listing.findUnique({
      where: { externalSource_externalKey: { externalSource: DDF_SOURCE, externalKey: "NS-FIX-1002" } },
    });
    expect(removed).toBeTruthy();
    expect(removed?.status).toBe("INACTIVE");
  });
});
