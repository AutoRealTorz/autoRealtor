import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(root);

const prismaBin = join(root, "node_modules", ".bin", "prisma");
const tsxBin = join(root, "node_modules", ".bin", "tsx");
const postgresSchema = "prisma/schema.postgresql.prisma";

function isPostgresUrl(url) {
  return url.startsWith("postgres://") || url.startsWith("postgresql://");
}

function run(command, args, env) {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    env,
    cwd: root,
  });
  if (result.error) {
    console.error(result.error);
    process.exit(1);
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

const runtimeUrl = process.env.DATABASE_URL?.trim() || process.env.DATABASE_URL_UNPOOLED?.trim();
const schemaUrl = process.env.DATABASE_URL_UNPOOLED?.trim() || process.env.DATABASE_URL?.trim();

if (!runtimeUrl || !schemaUrl) {
  console.error("vercel-db-init requires DATABASE_URL or DATABASE_URL_UNPOOLED.");
  process.exit(1);
}

if (!isPostgresUrl(schemaUrl) || !isPostgresUrl(runtimeUrl)) {
  console.error("vercel-db-init expects a Postgres DATABASE_URL.");
  process.exit(1);
}

console.log(
  process.env.DATABASE_URL_UNPOOLED?.trim()
    ? "Pushing Postgres schema with DATABASE_URL_UNPOOLED."
    : "Pushing Postgres schema with DATABASE_URL.",
);

run(prismaBin, ["db", "push", "--schema", postgresSchema, "--skip-generate", "--accept-data-loss"], {
  ...process.env,
  DATABASE_URL: schemaUrl,
  CI: process.env.CI ?? "true",
});

process.env.DATABASE_URL = runtimeUrl;
const prisma = new PrismaClient();

try {
  const count = await prisma.listing.count();
  const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  if (count === 0 && demoMode) {
    console.log("Listing table is empty and NEXT_PUBLIC_DEMO_MODE=true; seeding demo data once.");
    run(tsxBin, ["prisma/seed.ts"], {
      ...process.env,
      DATABASE_URL: runtimeUrl,
    });
    const seeded = await prisma.listing.count();
    console.log(`Seeded demo data (${seeded} listing(s)).`);
  } else if (count > 0) {
    console.log(`Database already has ${count} listing(s); skipping seed so existing data is kept.`);
  } else {
    console.log("Listing table is empty and demo mode is off; skipping seed.");
  }

  await applyLaunchHygiene(prisma);
} finally {
  await prisma.$disconnect();
}

async function applyLaunchHygiene(prisma) {
  const fictionalEmails = ["camille@demo.gondova.ca", "priya@demo.gondova.ca", "owen@demo.gondova.ca"];
  if (process.env.GONDOVA_SEED_FICTIONAL_AGENTS !== "true") {
    const fictionalUsers = await prisma.user.findMany({
      where: { email: { in: fictionalEmails } },
      select: { id: true },
    });
    if (fictionalUsers.length > 0) {
      await prisma.realtorProfile.updateMany({
        where: { userId: { in: fictionalUsers.map((user) => user.id) } },
        data: { active: false },
      });
      await prisma.user.updateMany({
        where: { id: { in: fictionalUsers.map((user) => user.id) } },
        data: { active: false },
      });
      console.log(`Deactivated ${fictionalUsers.length} fictional seeded agent account(s) for launch.`);
    }
  }

  const partnerUpdates = [
    {
      match: ["Harbour & Hill Inspections (sample)", "Bedford Basin Home Checks (sample)"],
      data: {
        name: "Home inspector request",
        firm: "Home inspector referral",
        city: "Nova Scotia",
        phone: "902-980-0070",
        email: "hello@gondova.ca",
        summary:
          "Request an introduction to a Nova Scotia home inspector. Gondova records consent and a status. It does not hire an inspector or name a preferred firm.",
      },
    },
    {
      match: ["Sample Peninsula Mortgage"],
      data: {
        name: "Mortgage broker request",
        firm: "Mortgage broker referral",
        city: "Nova Scotia",
        phone: "902-980-0070",
        email: "hello@gondova.ca",
        summary:
          "Request an introduction to a mortgage broker or lender. This is not a loan commitment and Gondova does not name a preferred lender.",
      },
    },
    {
      match: ["Sample Citadel Law", "Sample Narrows Legal"],
      data: {
        name: "Real estate lawyer request",
        firm: "Real estate lawyer referral",
        city: "Nova Scotia",
        phone: "902-980-0070",
        email: "hello@gondova.ca",
        summary:
          "Request an introduction to a Nova Scotia real estate lawyer. Gondova does not retain counsel or name a preferred firm.",
      },
    },
  ];

  for (const update of partnerUpdates) {
    const result = await prisma.partner.updateMany({
      where: { firm: { in: update.match } },
      data: update.data,
    });
    if (result.count > 0) {
      console.log(`Rewrote ${result.count} fictional partner row(s) to generic referral requests.`);
    }
  }

  const staleRates = await prisma.purchaseJourney.updateMany({
    where: { commissionRatePercent: 2.5 },
    data: { commissionRatePercent: 2 },
  });
  if (staleRates.count > 0) {
    console.log(`Updated ${staleRates.count} purchase journey commission default(s) from 2.5 to 2.`);
  }
}
