import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DEFAULT_BUY_SIDE_COMMISSION_PERCENT } from "../src/lib/cashback";
import { JOURNEY_TASKS } from "../src/lib/journey";
import { SAMPLE_LISTINGS } from "../src/lib/listings/sample-feed";
import { DEMO_ACCOUNTS, DEMO_PASSWORD, REALTORS } from "../src/lib/sample-data";
import { zonedDateTimeToUtc } from "../src/lib/time";

const prisma = new PrismaClient();

async function main() {
  await prisma.consentRecord.deleteMany();
  await prisma.message.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.serviceBooking.deleteMany();
  await prisma.journeyTask.deleteMany();
  await prisma.purchaseJourney.deleteMany();
  await prisma.matchAttempt.deleteMany();
  await prisma.showing.deleteMany();
  await prisma.listing.deleteMany();
  await prisma.availabilityWindow.deleteMany();
  await prisma.serviceArea.deleteMany();
  await prisma.realtorProfile.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  for (const account of DEMO_ACCOUNTS) {
    await prisma.user.create({
      data: {
        email: account.email,
        name: account.name,
        role: account.role,
        passwordHash,
        phone: account.role === "BUYER" ? "902-555-0148" : null,
      },
    });
  }

  for (const realtor of REALTORS) {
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

  const avery = await prisma.user.findUniqueOrThrow({ where: { email: "avery@demo.autorealtor.test" } });
  const milan = await prisma.user.findUniqueOrThrow({
    where: { email: "milan@demo.autorealtor.test" },
    include: { realtorProfile: true },
  });
  const camille = await prisma.user.findUniqueOrThrow({
    where: { email: "camille@demo.autorealtor.test" },
    include: { realtorProfile: true },
  });
  const listing = await prisma.listing.findUniqueOrThrow({ where: { slug: "south-end-harbourview" } });
  if (!milan.realtorProfile || !camille.realtorProfile) {
    throw new Error("Sample realtor profiles were not created.");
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
      status: "ACCEPTED",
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
            note: "Another realtor accepted.",
          },
        ],
      },
    },
  });

  await prisma.purchaseJourney.create({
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
          providerName: "Harbour & Hill Inspections (sample)",
          status: "REQUESTED",
        },
      },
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

  console.log(`Seeded ${SAMPLE_LISTINGS.length} fictional listings, ${REALTORS.length} realtors, and one purchase in progress.`);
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
