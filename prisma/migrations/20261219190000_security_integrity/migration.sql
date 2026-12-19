-- AlterTable
ALTER TABLE "User" ADD COLUMN "sessionVersion" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "User" ADD COLUMN "active" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "User" ADD COLUMN "emailVerifiedAt" DATETIME;
ALTER TABLE "User" ADD COLUMN "claimTokenHash" TEXT;
ALTER TABLE "User" ADD COLUMN "claimTokenExpiresAt" DATETIME;
ALTER TABLE "User" ADD COLUMN "resetTokenHash" TEXT;
ALTER TABLE "User" ADD COLUMN "resetTokenExpiresAt" DATETIME;

UPDATE "User" SET "emailVerifiedAt" = CURRENT_TIMESTAMP WHERE "emailVerifiedAt" IS NULL;

CREATE UNIQUE INDEX "User_claimTokenHash_key" ON "User"("claimTokenHash");
CREATE UNIQUE INDEX "User_resetTokenHash_key" ON "User"("resetTokenHash");

-- AlterTable
ALTER TABLE "Showing" ADD COLUMN "idempotencyKey" TEXT;
CREATE UNIQUE INDEX "Showing_idempotencyKey_key" ON "Showing"("idempotencyKey");

-- CreateTable
CREATE TABLE "RealtorSlotLock" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "realtorId" TEXT NOT NULL,
    "showingId" TEXT NOT NULL,
    "slotStart" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RealtorSlotLock_realtorId_fkey" FOREIGN KEY ("realtorId") REFERENCES "RealtorProfile" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "RealtorSlotLock_showingId_fkey" FOREIGN KEY ("showingId") REFERENCES "Showing" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "RealtorSlotLock_realtorId_slotStart_key" ON "RealtorSlotLock"("realtorId", "slotStart");
CREATE INDEX "RealtorSlotLock_showingId_idx" ON "RealtorSlotLock"("showingId");

-- AlterTable
ALTER TABLE "SavedSearch" ADD COLUMN "lastPricesJson" TEXT;

-- AlterTable
ALTER TABLE "AlertHit" ADD COLUMN "dedupeKey" TEXT NOT NULL DEFAULT '';
UPDATE "AlertHit" SET "dedupeKey" = "id" WHERE "dedupeKey" = '';
CREATE UNIQUE INDEX "AlertHit_savedSearchId_dedupeKey_key" ON "AlertHit"("savedSearchId", "dedupeKey");

-- AlterTable
ALTER TABLE "TransactionFile" ADD COLUMN "closedAt" DATETIME;
