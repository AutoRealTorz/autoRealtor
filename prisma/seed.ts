import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DEFAULT_BUY_SIDE_COMMISSION_PERCENT } from "../src/lib/cashback";
import { IMPLIED_INQUIRY_CONSENT_TEXT, impliedInquiryExpiry } from "../src/lib/casl";
import { WWREI_TEXT } from "../src/lib/copy";
import { buildRebateSchedule, defaultConditionDueDates } from "../src/lib/compliance";
import { JOURNEY_TASKS } from "../src/lib/journey";
import { SAMPLE_LISTINGS } from "../src/lib/listings/sample-feed";
import { SAMPLE_PARTNERS } from "../src/lib/partners";
import { DEMO_PASSWORD, seededDemoAccounts, seededRealtors } from "../src/lib/sample-data";
import { serviceByKind } from "../src/lib/services";
import { newUnsubscribeToken } from "../src/lib/tokens";
import { OFFER_TIMEOUT_SETTING_KEY } from "../src/lib/timeouts";
import { occupiedSlotStarts } from "../src/lib/slots";
import { zonedDateTimeToUtc } from "../src/lib/time";

const prisma = new PrismaClient();

async function main() {
  await prisma.syncRun.deleteMany();
  await prisma.outboxJob.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.signatureEvent.deleteMany();
  await prisma.documentAudit.deleteMany();
  await prisma.transactionDocument.deleteMany();
  await prisma.partnerReferral.deleteMany();
  await prisma.offerCondition.deleteMany();
  await prisma.transactionFile.deleteMany();
  await prisma.alertHit.deleteMany();
  await prisma.savedSearch.deleteMany();
  await prisma.consentRecord.deleteMany();
  await prisma.message.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.serviceBooking.deleteMany();
  await prisma.journeyTask.deleteMany();
  await prisma.purchaseJourney.deleteMany();
  await prisma.realtorSlotLock.deleteMany();
  await prisma.matchAttempt.deleteMany();
  await prisma.showing.deleteMany();
  await prisma.listing.deleteMany();
  await prisma.availabilityWindow.deleteMany();
  await prisma.serviceArea.deleteMany();
  await prisma.realtorProfile.deleteMany();
  await prisma.partner.deleteMany();
  await prisma.appSetting.deleteMany();
  await prisma.phoneVerificationCode.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const demoAccounts = seededDemoAccounts();
  const realtors = seededRealtors();

  for (const account of demoAccounts) {
    await prisma.user.create({
      data: {
        email: account.email,
        name: account.name,
        role: account.role,
        passwordHash,
        phone: account.role === "BUYER" ? "902-555-0148" : null,
        unsubscribeToken: newUnsubscribeToken(),
        emailVerifiedAt: new Date(),
        phoneVerifiedAt: account.role === "BUYER" ? new Date() : null,
        active: true,
        sessionVersion: 0,
      },
    });
  }

  await prisma.appSetting.create({
    data: { key: OFFER_TIMEOUT_SETTING_KEY, value: "15" },
  });

  for (const partner of SAMPLE_PARTNERS) {
    await prisma.partner.create({ data: partner });
  }

  for (const realtor of realtors) {
    const user = await prisma.user.findUniqueOrThrow({ where: { email: realtor.email } });
    await prisma.realtorProfile.create({
      data: {
        userId: user.id,
        licenceNumber: realtor.licenceNumber,
        brokerage: realtor.brokerage,
        bio: realtor.bio,
        rating: realtor.rating,
        reviewCount: realtor.reviewCount,
        active: true,
        areas: { create: realtor.areas.map((neighbourhood) => ({ neighbourhood })) },
        windows: { create: realtor.windows },
      },
    });
  }

  for (const listing of SAMPLE_LISTINGS) {
    await prisma.listing.create({
      data: {
        id: `seed-listing-${listing.slug}`,
        slug: listing.slug,
        address: listing.address,
        neighbourhood: listing.neighbourhood,
        city: listing.city,
        province: listing.province,
        postalCode: listing.postalCode,
        municipality: listing.municipality,
        price: listing.price,
        beds: listing.beds,
        baths: listing.baths,
        sqft: listing.sqft,
        lotSqft: listing.lotSqft,
        propertyType: listing.propertyType,
        yearBuilt: listing.yearBuilt,
        description: listing.description,
        fakeMlsNumber: listing.fakeMlsNumber,
        featured: listing.featured,
        status: listing.status,
        lat: listing.lat,
        lng: listing.lng,
        taxesAnnual: listing.taxesAnnual,
        assessmentValue: listing.assessmentValue,
        daysOnMarket: listing.daysOnMarket,
        listedAt: new Date(listing.listedAt),
        sellerBrokerage: listing.sellerBrokerage,
        heating: listing.heating,
        water: listing.water,
        sewer: listing.sewer,
        parking: listing.parking,
        basement: listing.basement,
        condoFees: listing.condoFees,
        pidSample: listing.pidSample,
        photosJson: JSON.stringify(listing.photos),
        featuresJson: JSON.stringify(listing.features),
        assessmentHistoryJson: JSON.stringify(listing.assessmentHistory),
        taxHistoryJson: JSON.stringify(listing.taxHistory),
        priceHistoryJson: JSON.stringify(listing.priceHistory),
        source: listing.source,
      },
    });
  }

  const avery = await prisma.user.findUniqueOrThrow({ where: { email: "avery@demo.gondova.ca" } });
  const milan = await prisma.user.findUniqueOrThrow({
    where: { email: "milan@demo.gondova.ca" },
    include: { realtorProfile: true },
  });
  const camille = await prisma.user.findUniqueOrThrow({
    where: { email: "camille@demo.gondova.ca" },
    include: { realtorProfile: true },
  });
  const listing = await prisma.listing.findUniqueOrThrow({ where: { slug: "south-end-harbourview" } });
  if (!milan.realtorProfile || !camille.realtorProfile) {
    throw new Error("Sample agent profiles were not created.");
  }

  await prisma.favorite.create({
    data: { userId: avery.id, listingId: listing.id },
  });

  const showing = await prisma.showing.create({
    data: {
      buyerId: avery.id,
      realtorId: milan.realtorProfile.id,
      listingId: listing.id,
      addressLabel: `${listing.address}, ${listing.neighbourhood}`,
      neighbourhood: listing.neighbourhood,
      city: listing.city,
      price: listing.price,
      startsAt: zonedDateTimeToUtc("2026-12-01", "11:00"),
      durationMinutes: 60,
      status: "CLAIMED",
      matchNote: "Milan Gonda is first in line with a 4.9 rating, 0 open assignments, and a free hour in South End.",
      createdAt: new Date("2026-11-20T15:00:00.000Z"),
      attempts: {
        create: [
          {
            realtorId: milan.realtorProfile.id,
            rank: 1,
            outcome: "ACCEPTED",
            note: "Accepted the seeded sample visit.",
          },
          {
            realtorId: camille.realtorProfile.id,
            rank: 2,
            outcome: "SKIPPED",
            note: "Another agent accepted.",
          },
        ],
      },
    },
  });

  for (const slotStart of occupiedSlotStarts(showing.startsAt, showing.durationMinutes)) {
    await prisma.realtorSlotLock.create({
      data: {
        realtorId: milan.realtorProfile.id,
        showingId: showing.id,
        slotStart,
      },
    });
  }

  await prisma.consentRecord.create({
    data: {
      userId: avery.id,
      kind: "WWREI",
      channel: "WEB",
      consentType: "EXPRESS",
      source: "SHOWING_INQUIRY",
      purpose: "AGENCY",
      textShown: WWREI_TEXT,
      createdAt: new Date("2026-11-20T15:00:00.000Z"),
    },
  });

  await prisma.consentRecord.create({
    data: {
      userId: avery.id,
      kind: "INQUIRY",
      channel: "EMAIL_SMS",
      consentType: "IMPLIED",
      source: "SHOWING_INQUIRY",
      purpose: "INQUIRY",
      textShown: IMPLIED_INQUIRY_CONSENT_TEXT,
      expiresAt: impliedInquiryExpiry(new Date("2026-11-20T15:00:00.000Z")),
      createdAt: new Date("2026-11-20T15:00:00.000Z"),
    },
  });

  await prisma.savedSearch.create({
    data: {
      userId: avery.id,
      name: "South End detached under $1.5M",
      criteriaJson: JSON.stringify({
        city: "Halifax",
        neighbourhood: "South End",
        maxPrice: 1500000,
        minBeds: 3,
        propertyType: "Detached",
      }),
      alertFrequency: "DAILY",
      channel: "EMAIL",
    },
  });

  const journey = await prisma.purchaseJourney.create({
    data: {
      buyerId: avery.id,
      realtorId: milan.realtorProfile.id,
      showingId: showing.id,
      listingId: listing.id,
      addressLabel: showing.addressLabel,
      neighbourhood: listing.neighbourhood,
      price: listing.price,
      commissionRatePercent: DEFAULT_BUY_SIDE_COMMISSION_PERCENT,
      milestone: "SHOWING",
      cashbackStatus: "ESTIMATED",
      createdAt: new Date("2026-12-01T16:00:00.000Z"),
      tasks: {
        create: JOURNEY_TASKS.map((task, index) => ({
          phase: task.phase,
          title: task.title,
          detail: task.detail,
          advice: task.advice,
          sortOrder: index,
          status: index === 0 ? "DONE" : index === 1 ? "IN_PROGRESS" : "TODO",
        })),
      },
      services: {
        create: {
          kind: "INSPECTION",
          providerName: serviceByKind("INSPECTION")?.providerName ?? "Home inspection request",
          status: "REQUESTED",
        },
      },
    },
  });

  await prisma.transactionFile.create({
    data: {
      journeyId: journey.id,
      buyerId: avery.id,
      realtorId: milan.realtorProfile.id,
      listingId: listing.id,
      addressLabel: showing.addressLabel,
      rebateScheduleJson: JSON.stringify(buildRebateSchedule(listing.price, DEFAULT_BUY_SIDE_COMMISSION_PERCENT)),
      offerPrice: listing.price,
      conditions: {
        create: defaultConditionDueDates(new Date("2026-12-02T12:00:00.000Z")).map((item) => ({
          kind: item.kind,
          label: item.label,
          dueAt: item.dueAt,
          sortOrder: item.sortOrder,
        })),
      },
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: avery.id,
      actorRole: "BUYER",
      eventType: "SHOWING_REQUESTED",
      entityType: "Showing",
      entityId: showing.id,
      summary: "Avery Chen requested the seeded South End showing.",
      payloadJson: JSON.stringify({ seeded: true }),
    },
  });

  await prisma.message.create({
    data: {
      userId: avery.id,
      showingId: showing.id,
      channel: "IN_APP",
      template: "showing_confirmed",
      subject: "Showing confirmed for 88 Fictional Harbourview",
      body: "Sample confirmation for Avery Chen. Milan Gonda accepted the seeded visit.",
      status: "DELIVERED",
    },
  });

  console.log(`Seeded ${SAMPLE_LISTINGS.length} fictional listings, ${realtors.length} agents, and one purchase in progress.`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error: unknown) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
