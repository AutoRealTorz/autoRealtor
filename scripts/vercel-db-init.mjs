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
} finally {
  await prisma.$disconnect();
}
