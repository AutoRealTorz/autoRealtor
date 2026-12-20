import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PrismaClient } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";
import { runSavedSearchAlertsForUser } from "./alert-runner";
import { ensureDatabaseReady, prisma as appPrisma } from "./db";
import { loadCandidates } from "./dispatch";
import { runBackgroundJobs } from "./jobs";
import { clusterPins } from "./map-cluster";
import { drainOutbox, enqueueTransactional, OUTBOX_KIND } from "./outbox";
import { parsePageParams } from "./pagination";
import { listingWhere, searchListingPins, searchListings } from "./listings/query";
import { mapTileUrl } from "./map-tiles";
import { newUnsubscribeToken } from "./tokens";

const prisma = new PrismaClient();

describe("P1 scalability", () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("opens SQLite in WAL mode with a busy timeout", async () => {
    await ensureDatabaseReady();
    const mode = await appPrisma.$queryRawUnsafe<Array<{ journal_mode: string }>>("PRAGMA journal_mode;");
    const timeout = await appPrisma.$queryRawUnsafe<Array<{ timeout: number }>>("PRAGMA busy_timeout;");
    expect(String(mode[0]?.journal_mode ?? "").toLowerCase()).toBe("wal");
    expect(Number(timeout[0]?.timeout ?? 0)).toBeGreaterThanOrEqual(5000);
  });

  it("keeps a Postgres schema and PostGIS guide in tree", () => {
    const schema = readFileSync(resolve("prisma/schema.postgresql.prisma"), "utf8");
    expect(schema).toContain('provider = "postgresql"');
    expect(schema).toContain("model Listing");
    expect(schema).toContain("model OutboxJob");
    expect(schema).toContain("model PhoneVerificationCode");
    expect(schema).toContain("emailVerifyTokenHash");
    expect(schema).toContain("phoneVerifiedAt");
    const guide = readFileSync(resolve("docs/postgres.md"), "utf8");
    expect(guide).toContain("connection_limit");
    const pkg = JSON.parse(readFileSync(resolve("package.json"), "utf8")) as {
      scripts: Record<string, string>;
    };
    expect(pkg.scripts["vercel-build"]).toContain("scripts/vercel-db-init.mjs");
    const init = readFileSync(resolve("scripts/vercel-db-init.mjs"), "utf8");
    expect(init).toContain("DATABASE_URL_UNPOOLED");
    expect(init).toContain('NEXT_PUBLIC_DEMO_MODE === "true"');
    expect(init).toContain("prisma.listing.count()");
    expect(init).toContain("--skip-generate");
    expect(init).toContain("--accept-data-loss");
    const postgis = readFileSync(resolve("prisma/postgres/postgis.sql"), "utf8");
    expect(postgis).toContain("GIST");
  });

  it("searches listings by viewport, filters, and pagination", async () => {
    const page = await searchListings(
      {
        status: "ACTIVE",
        minBeds: 2,
        south: 44.6,
        north: 44.72,
        west: -63.7,
        east: -63.5,
        sort: "price-asc",
      },
      { page: 1, pageSize: 5 },
    );
    expect(page.listings.length).toBeGreaterThan(0);
    expect(page.listings.length).toBeLessThanOrEqual(5);
    expect(page.pageSize).toBe(5);
    expect(page.listings.every((listing) => listing.status === "ACTIVE" && listing.beds >= 2)).toBe(true);
    expect(page.listings.every((listing) => listing.lat >= 44.6 && listing.lat <= 44.72)).toBe(true);
    if (page.listings.length >= 2) {
      expect(page.listings[0]!.price).toBeLessThanOrEqual(page.listings[1]!.price);
    }
  });

  it("returns lightweight map pins and clusters dense viewports", async () => {
    const pins = await searchListingPins({ status: "ACTIVE" }, { cap: 2000 });
    expect(pins.pins.length).toBeGreaterThan(0);
    expect(Object.keys(pins.pins[0]!).sort()).toEqual(["id", "lat", "lng", "price", "slug", "status"]);
    const clustered = clusterPins(
      pins.pins,
      { north: 45, south: 44.5, east: -63.3, west: -63.9 },
      10,
    );
    expect(clustered.length).toBeGreaterThan(0);
    expect(clustered.length).toBeLessThanOrEqual(pins.pins.length);
  });

  it("loads dispatch candidates from the listing neighbourhood and time window", async () => {
    const listing = await prisma.listing.findFirstOrThrow({ where: { neighbourhood: "South End" } });
    const startsAt = new Date("2027-06-15T15:00:00.000Z");
    const candidates = await loadCandidates(undefined, prisma, {
      neighbourhood: listing.neighbourhood,
      startsAt,
      durationMinutes: 60,
    });
    expect(candidates.length).toBeGreaterThan(0);
    expect(candidates.every((candidate) => candidate.serviceAreas.includes("South End"))).toBe(true);
    const allActive = await prisma.realtorProfile.count({ where: { active: true } });
    expect(candidates.length).toBeLessThanOrEqual(allActive);
  });

  it("does not run timeout sweeps from GET page modules", () => {
    const pages = [
      "src/app/admin/page.tsx",
      "src/app/agent/page.tsx",
      "src/app/showings/[id]/page.tsx",
    ];
    for (const page of pages) {
      const source = readFileSync(resolve(page), "utf8");
      expect(source).not.toContain("processExpiredOffers");
    }
  });

  it("expires offers through the background worker path", async () => {
    const buyer = await prisma.user.create({
      data: {
        email: `worker-${Date.now()}@demo.gondova.ca`,
        passwordHash: "x",
        name: "Worker Buyer",
        role: "BUYER",
        unsubscribeToken: newUnsubscribeToken(),
        emailVerifiedAt: new Date(),
      },
    });
    const realtor = await prisma.realtorProfile.findFirstOrThrow();
    const showing = await prisma.showing.create({
      data: {
        buyerId: buyer.id,
        realtorId: realtor.id,
        addressLabel: "Worker timeout house",
        neighbourhood: "South End",
        city: "Halifax",
        price: 500_000,
        startsAt: new Date("2027-07-01T15:00:00.000Z"),
        status: "MATCHED",
        offerExpiresAt: new Date(Date.now() - 1000),
        attempts: { create: [{ realtorId: realtor.id, rank: 1, outcome: "OFFERED" }] },
      },
    });
    const result = await runBackgroundJobs({ jobs: ["timeouts"] });
    expect(result.timeouts?.length).toBeGreaterThan(0);
    const updated = await prisma.showing.findUniqueOrThrow({ where: { id: showing.id } });
    expect(updated.status).not.toBe("MATCHED");
    await prisma.matchAttempt.deleteMany({ where: { showingId: showing.id } });
    await prisma.realtorSlotLock.deleteMany({ where: { showingId: showing.id } });
    await prisma.showing.delete({ where: { id: showing.id } });
    await prisma.user.delete({ where: { id: buyer.id } });
  });

  it("caps list pagination", () => {
    const parsed = parsePageParams({ page: "2", pageSize: "500" });
    expect(parsed.page).toBe(2);
    expect(parsed.pageSize).toBe(100);
    expect(parsed.skip).toBe(100);
  });

  it("enqueues and drains outbox jobs", async () => {
    process.env.OUTBOX_AUTO_DRAIN = "false";
    const user = await prisma.user.create({
      data: {
        email: `outbox-${Date.now()}@demo.gondova.ca`,
        passwordHash: "x",
        name: "Outbox Buyer",
        role: "BUYER",
        unsubscribeToken: newUnsubscribeToken(),
        emailVerifiedAt: new Date(),
      },
    });
    const job = await enqueueTransactional({
      userId: user.id,
      email: user.email,
      rendered: {
        template: "showing-requested",
        subject: "Queued",
        emailBody: "Queued body",
        smsBody: "Queued sms",
      },
    });
    expect(job.kind).toBe(OUTBOX_KIND.MESSAGE_TRANSACTIONAL);
    const stored = await prisma.outboxJob.findUniqueOrThrow({ where: { id: job.id } });
    expect(["PENDING", "DONE"]).toContain(stored.status);
    if (stored.status !== "DONE") {
      await drainOutbox({ limit: 10 });
    }
    const drained = await prisma.outboxJob.findUniqueOrThrow({ where: { id: job.id } });
    expect(drained.status).toBe("DONE");
    const messages = await prisma.message.findMany({ where: { userId: user.id } });
    expect(messages.length).toBeGreaterThan(0);
    await prisma.message.deleteMany({ where: { userId: user.id } });
    await prisma.outboxJob.deleteMany({ where: { id: job.id } });
    await prisma.user.delete({ where: { id: user.id } });
    delete process.env.OUTBOX_AUTO_DRAIN;
  });

  it("evaluates saved-search alerts with indexed listing queries", async () => {
    const user = await prisma.user.create({
      data: {
        email: `alerts-${Date.now()}@demo.gondova.ca`,
        passwordHash: "x",
        name: "Alert Buyer",
        role: "BUYER",
        unsubscribeToken: newUnsubscribeToken(),
        emailVerifiedAt: new Date(),
        marketingConsent: true,
      },
    });
    await prisma.consentRecord.create({
      data: {
        userId: user.id,
        kind: "ALERTS",
        channel: "EMAIL_SMS",
        consentType: "EXPRESS",
        purpose: "ALERTS",
        textShown: "express",
      },
    });
    const search = await prisma.savedSearch.create({
      data: {
        userId: user.id,
        name: "Halifax alerts",
        criteriaJson: JSON.stringify({ city: "Halifax" }),
        alertFrequency: "INSTANT",
      },
    });
    const result = await runSavedSearchAlertsForUser({ userId: user.id, previewOnly: true });
    expect(result.searchCount).toBe(1);
    const hits = await prisma.alertHit.findMany({ where: { savedSearchId: search.id } });
    expect(hits.length).toBeGreaterThan(0);
    await prisma.alertHit.deleteMany({ where: { savedSearchId: search.id } });
    await prisma.savedSearch.delete({ where: { id: search.id } });
    await prisma.consentRecord.deleteMany({ where: { userId: user.id } });
    await prisma.user.delete({ where: { id: user.id } });
  });

  it("builds indexed listing where clauses and defaults map tiles", () => {
    const where = listingWhere({
      status: "ACTIVE",
      city: "Halifax",
      minPrice: 400000,
      south: 44.6,
      north: 44.7,
      west: -63.7,
      east: -63.5,
    });
    expect(where.status).toBe("ACTIVE");
    expect(where.city).toBe("Halifax");
    expect(where.lat).toEqual({ gte: 44.6, lte: 44.7 });
    expect(mapTileUrl({})).toContain("openstreetmap");
    expect(mapTileUrl({ NEXT_PUBLIC_MAP_TILE_URL: "https://tiles.example.test/{z}/{x}/{y}.png" })).toContain(
      "tiles.example.test",
    );
  });

  it("keeps public listing pages free of getSession", () => {
    const listings = readFileSync(resolve("src/app/listings/(browse)/page.tsx"), "utf8");
    const header = readFileSync(resolve("src/components/site-header.tsx"), "utf8");
    const detail = readFileSync(resolve("src/app/listings/[slug]/page.tsx"), "utf8");
    expect(listings).not.toContain("getSession");
    expect(header).not.toContain("getSession");
    expect(detail).not.toContain("getSession");
    expect(listings).toContain("revalidate");
  });
});

