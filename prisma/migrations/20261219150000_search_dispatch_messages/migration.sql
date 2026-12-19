-- AlterTable
ALTER TABLE "User" ADD COLUMN "phone" TEXT;
ALTER TABLE "User" ADD COLUMN "marketingConsent" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Listing" ADD COLUMN "municipality" TEXT NOT NULL DEFAULT 'Halifax Regional Municipality';
ALTER TABLE "Listing" ADD COLUMN "lotSqft" INTEGER;
ALTER TABLE "Listing" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'ACTIVE';
ALTER TABLE "Listing" ADD COLUMN "lat" REAL NOT NULL DEFAULT 44.6488;
ALTER TABLE "Listing" ADD COLUMN "lng" REAL NOT NULL DEFAULT -63.5752;
ALTER TABLE "Listing" ADD COLUMN "taxesAnnual" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Listing" ADD COLUMN "assessmentValue" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Listing" ADD COLUMN "daysOnMarket" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Listing" ADD COLUMN "listedAt" DATETIME NOT NULL DEFAULT '2026-12-01 00:00:00';
ALTER TABLE "Listing" ADD COLUMN "sellerBrokerage" TEXT NOT NULL DEFAULT 'Sample listing brokerage';
ALTER TABLE "Listing" ADD COLUMN "heating" TEXT NOT NULL DEFAULT 'Heat pump';
ALTER TABLE "Listing" ADD COLUMN "water" TEXT NOT NULL DEFAULT 'Municipal';
ALTER TABLE "Listing" ADD COLUMN "sewer" TEXT NOT NULL DEFAULT 'Municipal';
ALTER TABLE "Listing" ADD COLUMN "parking" TEXT NOT NULL DEFAULT 'Driveway';
ALTER TABLE "Listing" ADD COLUMN "basement" TEXT NOT NULL DEFAULT 'Partial';
ALTER TABLE "Listing" ADD COLUMN "condoFees" INTEGER;
ALTER TABLE "Listing" ADD COLUMN "pidSample" TEXT NOT NULL DEFAULT 'SAMPLE-PID';
ALTER TABLE "Listing" ADD COLUMN "photosJson" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "Listing" ADD COLUMN "featuresJson" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "Listing" ADD COLUMN "assessmentHistoryJson" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "Listing" ADD COLUMN "taxHistoryJson" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "Listing" ADD COLUMN "priceHistoryJson" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "Listing" ADD COLUMN "source" TEXT NOT NULL DEFAULT 'sample-idx';

-- AlterTable
ALTER TABLE "Showing" ADD COLUMN "preferredJson" TEXT;
ALTER TABLE "Showing" ADD COLUMN "confirmedAt" DATETIME;

-- AlterTable
ALTER TABLE "PurchaseJourney" ADD COLUMN "milestone" TEXT NOT NULL DEFAULT 'SHOWING';
ALTER TABLE "PurchaseJourney" ADD COLUMN "cashbackStatus" TEXT NOT NULL DEFAULT 'ESTIMATED';

-- CreateTable
CREATE TABLE "Favorite" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Favorite_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Favorite_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Message" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "showingId" TEXT,
    "channel" TEXT NOT NULL,
    "direction" TEXT NOT NULL DEFAULT 'OUTBOUND',
    "template" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "readAt" DATETIME,
    CONSTRAINT "Message_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Message_showingId_fkey" FOREIGN KEY ("showingId") REFERENCES "Showing" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ConsentRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "textShown" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ConsentRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Favorite_userId_listingId_key" ON "Favorite"("userId", "listingId");

-- CreateIndex
CREATE INDEX "Favorite_userId_idx" ON "Favorite"("userId");

-- CreateIndex
CREATE INDEX "Listing_status_idx" ON "Listing"("status");

-- CreateIndex
CREATE INDEX "Listing_city_idx" ON "Listing"("city");

-- CreateIndex
CREATE INDEX "Listing_neighbourhood_idx" ON "Listing"("neighbourhood");

-- CreateIndex
CREATE INDEX "Listing_price_idx" ON "Listing"("price");

-- CreateIndex
CREATE INDEX "Message_userId_createdAt_idx" ON "Message"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "ConsentRecord_userId_idx" ON "ConsentRecord"("userId");
