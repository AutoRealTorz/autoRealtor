import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { appendAudit, AUDIT_EVENT } from "./audit";
import { canSendCommercial } from "./casl";
import { complianceChecklist } from "./compliance";
import { timeoutAndEscalate } from "./dispatch";
import { newUnsubscribeToken } from "./tokens";

const prisma = new PrismaClient();

describe("sqlite integration", () => {
  const email = `phase34-${Date.now()}@demo.autorealtor.test`;
  let userId = "";
  let showingId = "";
  let realtorA = "";
  let realtorB = "";

  beforeAll(async () => {
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: "x",
        name: "Test Buyer",
        role: "BUYER",
        unsubscribeToken: newUnsubscribeToken(),
      },
    });
    userId = user.id;

    const realtors = await prisma.realtorProfile.findMany({ take: 2, include: { user: true } });
    realtorA = realtors[0]?.id ?? "";
    realtorB = realtors[1]?.id ?? "";
  });

  afterAll(async () => {
    if (showingId) {
      await prisma.matchAttempt.deleteMany({ where: { showingId } });
      await prisma.showing.deleteMany({ where: { id: showingId } });
    }
    if (userId) {
      await prisma.consentRecord.deleteMany({ where: { userId } });
      await prisma.auditLog.deleteMany({ where: { actorId: userId } });
      await prisma.user.deleteMany({ where: { id: userId } });
    }
    await prisma.$disconnect();
  });

  it("records express consent, then honours unsubscribe", async () => {
    await prisma.consentRecord.create({
      data: {
        userId,
        kind: "ALERTS",
        channel: "EMAIL_SMS",
        consentType: "EXPRESS",
        source: "PORTAL",
        purpose: "ALERTS",
        textShown: "express",
      },
    });
    let consents = await prisma.consentRecord.findMany({ where: { userId } });
    expect(canSendCommercial(consents)).toBe(true);

    await prisma.consentRecord.updateMany({
      where: { userId, purpose: "ALERTS" },
      data: { withdrawnAt: new Date() },
    });
    consents = await prisma.consentRecord.findMany({ where: { userId } });
    expect(canSendCommercial(consents)).toBe(false);

    await appendAudit({
      actorId: userId,
      actorRole: "BUYER",
      eventType: AUDIT_EVENT.CASL_UNSUBSCRIBE,
      entityType: "User",
      entityId: userId,
      summary: "Test unsubscribe",
    });
    const events = await prisma.auditLog.findMany({ where: { actorId: userId, eventType: AUDIT_EVENT.CASL_UNSUBSCRIBE } });
    expect(events).toHaveLength(1);
  });

  it("escalates a timed-out offer to the next realtor", async () => {
    if (!realtorA || !realtorB) return;
    const listing = await prisma.listing.findFirst({ where: { neighbourhood: "South End" } });
    const showing = await prisma.showing.create({
      data: {
        buyerId: userId,
        realtorId: realtorA,
        listingId: listing?.id,
        addressLabel: "88 Fictional Harbourview, South End",
        neighbourhood: "South End",
        city: "Halifax",
        price: 1_245_000,
        startsAt: new Date("2027-01-12T15:00:00.000Z"),
        status: "MATCHED",
        offerExpiresAt: new Date("2026-12-01T00:00:00.000Z"),
        attempts: {
          create: [
            { realtorId: realtorA, rank: 1, outcome: "OFFERED" },
            { realtorId: realtorB, rank: 2, outcome: "QUEUED" },
          ],
        },
      },
    });
    showingId = showing.id;
    const result = await timeoutAndEscalate(showing.id, { force: true });
    expect(result.ok).toBe(true);
    const updated = await prisma.showing.findUniqueOrThrow({ where: { id: showing.id } });
    expect(["MATCHED", "FALLBACK"]).toContain(updated.status);
    if (updated.status === "MATCHED") {
      expect(updated.realtorId).toBe(realtorB);
    }
  });

  it("reads a seeded transaction file for the compliance queue", async () => {
    const file = await prisma.transactionFile.findFirst();
    expect(file).toBeTruthy();
    if (!file) return;
    const checklist = complianceChecklist(file);
    expect(typeof checklist.complete).toBe("boolean");
    expect(file.rebateScheduleJson.length).toBeGreaterThan(10);
    if (file.fintracStatus !== "VERIFIED") {
      expect(file.fintracVendorRef).toBeNull();
    } else {
      expect(file.fintracVendorRef).toMatch(/^demo-fintrac-/);
    }
  });
});
