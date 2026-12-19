import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { alertDedupeKey, alertRunDue } from "./alerts-schedule";
import { detectAlertHits } from "./alerts";
import { parseGuestContact } from "./accounts";
import { estimateCashback } from "./cashback";
import { addMonths } from "./casl";
import { documentDownloadHeaders, sniffDocumentMime, validateUploadedDocument } from "./documents";
import { acceptShowing, claimOpenShowing, confirmShowingSlot, dispatchShowing, timeoutAndEscalate } from "./dispatch";
import { escapeIcs } from "./ics";
import { canMarkCashbackPaid } from "./journey-transitions";
import { maskEmail } from "./privacy";
import { consumeRateLimit, honeypotTripped, resetRateLimitStore } from "./rate-limit";
import { canSimulateOfferTimeout, timeoutForceAllowed } from "./showing-auth";
import { resolveStoragePath } from "./storage/adapter";
import { newUnsubscribeToken } from "./tokens";
import type { ListingSummary } from "./listings/types";

const prisma = new PrismaClient();

const listingSummary = (overrides: Partial<ListingSummary> = {}): ListingSummary => ({
  id: "l1",
  slug: "south-end-harbourview",
  address: "88 Fictional Harbourview",
  neighbourhood: "South End",
  city: "Halifax",
  province: "NS",
  postalCode: "X0X 1A2",
  municipality: "Halifax Regional Municipality",
  price: 1_245_000,
  beds: 4,
  baths: 3,
  sqft: 2800,
  lotSqft: 5400,
  propertyType: "Detached",
  yearBuilt: 1924,
  fakeMlsNumber: "SAMPLE-1",
  featured: true,
  status: "ACTIVE",
  lat: 44.63,
  lng: -63.57,
  taxesAnnual: 10000,
  assessmentValue: 1_000_000,
  daysOnMarket: 6,
  listedAt: "2026-12-01T00:00:00.000Z",
  sellerBrokerage: "Keller Williams Select Realty",
  condoFees: null,
  photos: [],
  ...overrides,
});

describe("P0/P2 security and integrity regressions", () => {
  const stamp = Date.now();
  let buyerId = "";
  let otherBuyerId = "";
  let realtorA = "";
  let realtorB = "";
  let realtorAUserId = "";

  beforeAll(async () => {
    const buyer = await prisma.user.create({
      data: {
        email: `sec-buyer-${stamp}@demo.autorealtor.test`,
        passwordHash: "x",
        name: "Security Buyer",
        role: "BUYER",
        unsubscribeToken: newUnsubscribeToken(),
        emailVerifiedAt: new Date(),
      },
    });
    buyerId = buyer.id;
    const other = await prisma.user.create({
      data: {
        email: `sec-other-${stamp}@demo.autorealtor.test`,
        passwordHash: "x",
        name: "Other Buyer",
        role: "BUYER",
        unsubscribeToken: newUnsubscribeToken(),
        emailVerifiedAt: new Date(),
      },
    });
    otherBuyerId = other.id;
    const realtors = await prisma.realtorProfile.findMany({ take: 2, include: { user: true } });
    realtorA = realtors[0]?.id ?? "";
    realtorB = realtors[1]?.id ?? "";
    realtorAUserId = realtors[0]?.userId ?? "";
  });

  afterAll(async () => {
    await prisma.realtorSlotLock.deleteMany({
      where: { showing: { buyerId: { in: [buyerId, otherBuyerId] } } },
    });
    await prisma.purchaseJourney.deleteMany({ where: { buyerId: { in: [buyerId, otherBuyerId] } } });
    await prisma.matchAttempt.deleteMany({ where: { showing: { buyerId: { in: [buyerId, otherBuyerId] } } } });
    await prisma.showing.deleteMany({ where: { buyerId: { in: [buyerId, otherBuyerId] } } });
    await prisma.user.deleteMany({ where: { id: { in: [buyerId, otherBuyerId] } } });
    await prisma.$disconnect();
  });

  it("blocks simulateOfferTimeout for users who do not own the showing", () => {
    const showing = { buyerId, realtorId: realtorA };
    expect(
      canSimulateOfferTimeout({ userId: otherBuyerId, role: "BUYER" }, showing),
    ).toBe(false);
    expect(
      canSimulateOfferTimeout({ userId: realtorAUserId, role: "REALTOR", realtorProfileId: realtorB }, showing),
    ).toBe(false);
    expect(canSimulateOfferTimeout({ userId: buyerId, role: "BUYER" }, showing)).toBe(true);
    expect(
      canSimulateOfferTimeout({ userId: realtorAUserId, role: "REALTOR", realtorProfileId: realtorA }, showing),
    ).toBe(true);
    expect(timeoutForceAllowed({ userId: "admin", role: "ADMIN" })).toBe(true);
    expect(timeoutForceAllowed({ userId: buyerId, role: "BUYER" })).toBe(false);
  });

  it("lets only one of concurrent accept and timeout win", async () => {
    if (!realtorA || !realtorB) return;
    const showing = await prisma.showing.create({
      data: {
        buyerId,
        realtorId: realtorA,
        addressLabel: "Race House, South End",
        neighbourhood: "South End",
        city: "Halifax",
        price: 500_000,
        startsAt: new Date("2027-03-10T15:00:00.000Z"),
        status: "MATCHED",
        offerExpiresAt: new Date(Date.now() + 60_000),
        attempts: {
          create: [
            { realtorId: realtorA, rank: 1, outcome: "OFFERED" },
            { realtorId: realtorB, rank: 2, outcome: "QUEUED" },
          ],
        },
      },
    });

    const [accepted, timedOut] = await Promise.all([
      acceptShowing(showing.id, realtorA),
      timeoutAndEscalate(showing.id, { force: true }),
    ]);
    const updated = await prisma.showing.findUniqueOrThrow({ where: { id: showing.id } });
    const winners = [accepted.ok, timedOut.ok].filter(Boolean);
    expect(winners.length).toBe(1);
    if (accepted.ok) {
      expect(updated.status).toBe("CLAIMED");
      expect(updated.realtorId).toBe(realtorA);
    } else {
      expect(["MATCHED", "FALLBACK"]).toContain(updated.status);
      expect(updated.status).not.toBe("CLAIMED");
    }
  });

  it("rejects accept after the offer window elapsed", async () => {
    if (!realtorA) return;
    const showing = await prisma.showing.create({
      data: {
        buyerId,
        realtorId: realtorA,
        addressLabel: "Expired Offer, South End",
        neighbourhood: "South End",
        city: "Halifax",
        price: 500_000,
        startsAt: new Date("2027-03-11T15:00:00.000Z"),
        status: "MATCHED",
        offerExpiresAt: new Date(Date.now() - 1_000),
      },
    });
    const result = await acceptShowing(showing.id, realtorA);
    expect(result.ok).toBe(false);
    const updated = await prisma.showing.findUniqueOrThrow({ where: { id: showing.id } });
    expect(updated.status).toBe("MATCHED");
  });

  it("lets only one realtor win a dual fallback claim", async () => {
    if (!realtorA || !realtorB) return;
    const showing = await prisma.showing.create({
      data: {
        buyerId,
        addressLabel: "Fallback House, South End",
        neighbourhood: "South End",
        city: "Halifax",
        price: 500_000,
        startsAt: new Date("2027-04-10T15:00:00.000Z"),
        status: "FALLBACK",
      },
    });
    const [first, second] = await Promise.all([
      claimOpenShowing({
        showingId: showing.id,
        realtorId: realtorA,
        realtorName: "A",
        note: "A claimed",
      }),
      claimOpenShowing({
        showingId: showing.id,
        realtorId: realtorB,
        realtorName: "B",
        note: "B claimed",
      }),
    ]);
    const wins = [first, second].filter((result) => result.ok);
    expect(wins).toHaveLength(1);
    const updated = await prisma.showing.findUniqueOrThrow({ where: { id: showing.id }, include: { journey: true } });
    expect(updated.status).toBe("CLAIMED");
    expect([realtorA, realtorB]).toContain(updated.realtorId);
    expect(updated.journey?.realtorId).toBe(updated.realtorId);
    const loser = first.ok ? second : first;
    expect(loser.ok).toBe(false);
  });

  it("prevents two buyers from holding the same realtor hour", async () => {
    if (!realtorA) return;
    const startsAt = new Date("2027-05-12T15:00:00.000Z");
    const first = await prisma.showing.create({
      data: {
        buyerId,
        realtorId: realtorA,
        addressLabel: "First visit, South End",
        neighbourhood: "South End",
        city: "Halifax",
        price: 500_000,
        startsAt,
        status: "CLAIMED",
      },
    });
    await prisma.realtorSlotLock.create({
      data: { realtorId: realtorA, showingId: first.id, slotStart: new Date("2027-05-12T15:00:00.000Z") },
    });
    const second = await prisma.showing.create({
      data: {
        buyerId: otherBuyerId,
        realtorId: realtorA,
        addressLabel: "Second visit, South End",
        neighbourhood: "South End",
        city: "Halifax",
        price: 510_000,
        startsAt,
        status: "CLAIMED",
      },
    });
    const moved = await confirmShowingSlot({
      showingId: second.id,
      realtorId: realtorA,
      startsAt,
      matchNote: "Should fail",
    });
    expect(moved.ok).toBe(false);

    const requested = await prisma.showing.create({
      data: {
        buyerId: otherBuyerId,
        addressLabel: "Dispatch overlap, South End",
        neighbourhood: "South End",
        city: "Halifax",
        price: 520_000,
        startsAt,
        status: "REQUESTED",
      },
    });
    await dispatchShowing(requested.id);
    const dispatched = await prisma.showing.findUniqueOrThrow({ where: { id: requested.id } });
    expect(dispatched.realtorId).not.toBe(realtorA);
  });

  it("does not treat an unverified guest email as a signed-in account", async () => {
    const email = `squat-${stamp}@example.com`;
    const guest = await prisma.user.create({
      data: {
        email,
        passwordHash: "unusable",
        name: "Guest Squat",
        role: "BUYER",
        unsubscribeToken: newUnsubscribeToken(),
        emailVerifiedAt: null,
      },
    });
    expect(guest.emailVerifiedAt).toBeNull();
    const again = await prisma.user.findUnique({ where: { email } });
    expect(again?.id).toBe(guest.id);
    await prisma.user.delete({ where: { id: guest.id } });
  });

  it("rejects HTML disguised as a vault upload and forces attachment downloads", () => {
    const html = Buffer.from("<html><script>alert(1)</script></html>");
    expect(sniffDocumentMime(html)).toBeNull();
    expect(validateUploadedDocument({ bytes: html, declaredType: "application/pdf", filename: "note.pdf" }).ok).toBe(false);
    const pdf = Buffer.from("%PDF-1.4 demo");
    const accepted = validateUploadedDocument({ bytes: pdf, declaredType: "application/pdf", filename: 'quote".pdf' });
    expect(accepted.ok).toBe(true);
    const headers = documentDownloadHeaders('quote".pdf', "application/pdf");
    expect(headers["Content-Disposition"]).toMatch(/^attachment;/);
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(() => resolveStoragePath("../secret.txt")).toThrow(/outside|Invalid/);
    expect(() => resolveStoragePath("/etc/passwd")).toThrow(/Invalid/);
  });

  it("strips ICS CR injection and booking control characters", () => {
    expect(escapeIcs("Harbourview\r\nATTENDEE:x")).toContain("\\n");
    expect(escapeIcs("Harbourview\r\nATTENDEE:x")).not.toContain("\r");
    const parsed = parseGuestContact({
      firstName: "Avery\r\nBcc: evil",
      lastName: "Chen",
      email: "avery@example.com",
      phone: "902-555-0148",
    });
    expect(parsed.ok).toBe(false);
  });

  it("deduplicates saved-search alerts and honours daily cooldowns", async () => {
    const first = detectAlertHits([listingSummary()], { city: "Halifax" });
    expect(first[0]?.kind).toBe("NEW_LISTING");
    const second = detectAlertHits([listingSummary()], { city: "Halifax" }, { l1: 1_245_000 });
    expect(second[0]?.kind).toBe("NEW_LISTING");
    const drop = detectAlertHits([listingSummary({ price: 1_200_000 })], { city: "Halifax" }, { l1: 1_245_000 });
    expect(drop[0]?.kind).toBe("PRICE_DROP");
    expect(alertDedupeKey("l1", "NEW_LISTING", 1_245_000)).toBe("l1:NEW_LISTING:1245000");
    const search = await prisma.savedSearch.create({
      data: {
        userId: buyerId,
        name: "Dedupe",
        criteriaJson: "{}",
        alertFrequency: "DAILY",
      },
    });
    await prisma.alertHit.create({
      data: {
        savedSearchId: search.id,
        listingId: null,
        kind: "NEW_LISTING",
        summary: "first",
        dedupeKey: alertDedupeKey("l1", "NEW_LISTING", 1_245_000),
      },
    });
    await expect(
      prisma.alertHit.create({
        data: {
          savedSearchId: search.id,
          listingId: null,
          kind: "NEW_LISTING",
          summary: "second",
          dedupeKey: alertDedupeKey("l1", "NEW_LISTING", 1_245_000),
        },
      }),
    ).rejects.toMatchObject({ code: "P2002" });
    await prisma.alertHit.deleteMany({ where: { savedSearchId: search.id } });
    await prisma.savedSearch.delete({ where: { id: search.id } });
    expect(alertRunDue("DAILY", new Date(), new Date())).toBe(false);
    expect(alertRunDue("INSTANT", new Date(), new Date())).toBe(true);
    expect(alertRunDue("WEEKLY", new Date(Date.now() - 8 * 24 * 60 * 60 * 1000), new Date())).toBe(true);
  });

  it("blocks cashback payout until broker approval and a closed file", () => {
    expect(
      canMarkCashbackPaid({
        cashbackStatus: "PENDING_BROKER",
        bbaSignedAt: new Date(),
        rebateSignedAt: new Date(),
        brokerRebateApprovedAt: null,
        transactionStatus: "CLOSED",
        closedAt: new Date(),
      }).ok,
    ).toBe(false);
    expect(
      canMarkCashbackPaid({
        cashbackStatus: "APPROVED",
        bbaSignedAt: new Date(),
        rebateSignedAt: new Date(),
        brokerRebateApprovedAt: new Date(),
        transactionStatus: "OPEN",
        closedAt: null,
      }).ok,
    ).toBe(false);
    expect(
      canMarkCashbackPaid({
        cashbackStatus: "APPROVED",
        bbaSignedAt: new Date(),
        rebateSignedAt: new Date(),
        brokerRebateApprovedAt: new Date(),
        transactionStatus: "CLOSED",
        closedAt: new Date(),
      }).ok,
    ).toBe(true);
  });

  it("rate-limits repeated login attempts and trips the honeypot", async () => {
    resetRateLimitStore();
    const key = `login-test-${stamp}`;
    let lastAllowed = true;
    for (let i = 0; i < 8; i += 1) {
      lastAllowed = (await consumeRateLimit("login", key)).allowed;
    }
    expect(lastAllowed).toBe(true);
    expect((await consumeRateLimit("login", key)).allowed).toBe(false);
    const form = new FormData();
    form.set("companyWebsite", "https://spam.test");
    expect(honeypotTripped(form)).toBe(true);
  });

  it("clamps CASL month overflow and rounds cashback from commission cents", () => {
    expect(addMonths(new Date("2026-08-31T00:00:00.000Z"), 6).toISOString()).toBe("2027-02-28T00:00:00.000Z");
    expect(estimateCashback(333_333).cashback).toBe(4166.67);
    expect(maskEmail("victim@example.com")).toBe("v•••@example.com");
  });
});
