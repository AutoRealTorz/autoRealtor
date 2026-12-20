-- AlterTable
ALTER TABLE "Listing" ADD COLUMN "externalSource" TEXT;
ALTER TABLE "Listing" ADD COLUMN "externalKey" TEXT;
ALTER TABLE "Listing" ADD COLUMN "lastSyncedAt" DATETIME;
ALTER TABLE "Listing" ADD COLUMN "listingBrokerage" TEXT;
ALTER TABLE "Listing" ADD COLUMN "externalModifiedAt" DATETIME;
ALTER TABLE "Listing" ADD COLUMN "listingUrl" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Listing_externalSource_externalKey_key" ON "Listing"("externalSource", "externalKey");

-- CreateIndex
CREATE INDEX "Listing_externalSource_status_idx" ON "Listing"("externalSource", "status");

-- CreateIndex
CREATE INDEX "Listing_lastSyncedAt_idx" ON "Listing"("lastSyncedAt");

-- CreateTable
CREATE TABLE "SyncRun" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "source" TEXT NOT NULL,
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" DATETIME,
    "dryRun" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'RUNNING',
    "inserted" INTEGER NOT NULL DEFAULT 0,
    "updated" INTEGER NOT NULL DEFAULT 0,
    "deactivated" INTEGER NOT NULL DEFAULT 0,
    "skipped" INTEGER NOT NULL DEFAULT 0,
    "errors" INTEGER NOT NULL DEFAULT 0,
    "errorSummary" TEXT,
    "watermark" TEXT,
    "statsJson" TEXT
);

-- CreateIndex
CREATE INDEX "SyncRun_source_startedAt_idx" ON "SyncRun"("source", "startedAt");

-- CreateIndex
CREATE INDEX "SyncRun_status_startedAt_idx" ON "SyncRun"("status", "startedAt");
