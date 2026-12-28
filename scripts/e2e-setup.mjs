import { execSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(root);

process.env.DATABASE_URL = process.env.DATABASE_URL || "file:./e2e.db";
process.env.AUTH_SECRET = process.env.AUTH_SECRET || "e2e-only-secret-not-for-production";
process.env.NEXT_PUBLIC_DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE || "true";
process.env.GONDOVA_SEED_FICTIONAL_AGENTS = process.env.GONDOVA_SEED_FICTIONAL_AGENTS || "true";

execSync("npx prisma generate", { stdio: "inherit", env: process.env });
execSync("npx prisma migrate deploy", { stdio: "inherit", env: process.env });
execSync("npx tsx prisma/seed.ts", { stdio: "inherit", env: process.env });

console.log(`E2E database ready at ${process.env.DATABASE_URL}`);
