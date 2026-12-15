import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DEFAULT_BUY_SIDE_COMMISSION_PERCENT } from "../src/lib/cashback";
import { JOURNEY_TASKS } from "../src/lib/journey";
import { DEMO_ACCOUNTS, DEMO_PASSWORD, LISTINGS, REALTORS } from "../src/lib/sample-data";
import { zonedDateTimeToUtc } from "../src/lib/time";

const prisma = new PrismaClient();

async function main() {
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

  await prisma.listing.createMany({
    data: LISTINGS.map((listing) => ({ ...listing, province: "NS" })),
  });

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

  console.log(`Seeded ${LISTINGS.length} fictional listings, ${REALTORS.length} realtors, and one purchase in progress.`);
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
