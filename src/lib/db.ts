import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  sqliteConfigured?: Promise<void>;
};

function isSqliteUrl(url: string | undefined): boolean {
  if (!url) return true;
  return url.startsWith("file:") || url.startsWith("sqlite:");
}

export function databaseProvider(url: string | undefined = process.env.DATABASE_URL): "sqlite" | "postgresql" {
  if (!url) return "sqlite";
  if (url.startsWith("postgres://") || url.startsWith("postgresql://")) return "postgresql";
  return "sqlite";
}

async function configureSqlite(client: PrismaClient) {
  if (!isSqliteUrl(process.env.DATABASE_URL)) return;
  await client.$queryRawUnsafe("PRAGMA journal_mode=WAL;");
  await client.$queryRawUnsafe("PRAGMA busy_timeout=5000;");
  await client.$queryRawUnsafe("PRAGMA synchronous=NORMAL;");
  await client.$queryRawUnsafe("PRAGMA foreign_keys=ON;");
}

function createClient() {
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createClient();

export function ensureDatabaseReady(): Promise<void> {
  if (!globalForPrisma.sqliteConfigured) {
    globalForPrisma.sqliteConfigured = configureSqlite(prisma).catch((error) => {
      globalForPrisma.sqliteConfigured = undefined;
      throw error;
    });
  }
  return globalForPrisma.sqliteConfigured;
}

void ensureDatabaseReady();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
