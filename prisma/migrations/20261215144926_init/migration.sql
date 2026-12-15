-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "RealtorProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "licenceNumber" TEXT NOT NULL,
    "brokerage" TEXT NOT NULL,
    "bio" TEXT NOT NULL,
    "rating" REAL NOT NULL,
    "reviewCount" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "RealtorProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ServiceArea" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "realtorId" TEXT NOT NULL,
    "neighbourhood" TEXT NOT NULL,
    CONSTRAINT "ServiceArea_realtorId_fkey" FOREIGN KEY ("realtorId") REFERENCES "RealtorProfile" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AvailabilityWindow" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "realtorId" TEXT NOT NULL,
    "dayOfWeek" INTEGER NOT NULL,
    "startMinutes" INTEGER NOT NULL,
    "endMinutes" INTEGER NOT NULL,
    CONSTRAINT "AvailabilityWindow_realtorId_fkey" FOREIGN KEY ("realtorId") REFERENCES "RealtorProfile" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Listing" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "neighbourhood" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "province" TEXT NOT NULL DEFAULT 'NS',
    "postalCode" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "beds" REAL NOT NULL,
    "baths" REAL NOT NULL,
    "sqft" INTEGER NOT NULL,
    "propertyType" TEXT NOT NULL,
    "yearBuilt" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "fakeMlsNumber" TEXT NOT NULL,
    "featured" BOOLEAN NOT NULL DEFAULT false
);

-- CreateTable
CREATE TABLE "Showing" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "buyerId" TEXT NOT NULL,
    "realtorId" TEXT,
    "listingId" TEXT,
    "addressLabel" TEXT NOT NULL,
    "neighbourhood" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "pastedNotes" TEXT,
    "startsAt" DATETIME NOT NULL,
    "durationMinutes" INTEGER NOT NULL DEFAULT 60,
    "status" TEXT NOT NULL,
    "matchNote" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Showing_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Showing_realtorId_fkey" FOREIGN KEY ("realtorId") REFERENCES "RealtorProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Showing_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MatchAttempt" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "showingId" TEXT NOT NULL,
    "realtorId" TEXT NOT NULL,
    "rank" INTEGER NOT NULL,
    "outcome" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MatchAttempt_showingId_fkey" FOREIGN KEY ("showingId") REFERENCES "Showing" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "MatchAttempt_realtorId_fkey" FOREIGN KEY ("realtorId") REFERENCES "RealtorProfile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PurchaseJourney" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "buyerId" TEXT NOT NULL,
    "realtorId" TEXT,
    "showingId" TEXT,
    "listingId" TEXT,
    "addressLabel" TEXT NOT NULL,
    "neighbourhood" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "commissionRatePercent" REAL NOT NULL DEFAULT 2.5,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PurchaseJourney_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PurchaseJourney_realtorId_fkey" FOREIGN KEY ("realtorId") REFERENCES "RealtorProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "PurchaseJourney_showingId_fkey" FOREIGN KEY ("showingId") REFERENCES "Showing" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "PurchaseJourney_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "JourneyTask" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "journeyId" TEXT NOT NULL,
    "phase" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "detail" TEXT NOT NULL,
    "advice" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'TODO',
    CONSTRAINT "JourneyTask_journeyId_fkey" FOREIGN KEY ("journeyId") REFERENCES "PurchaseJourney" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ServiceBooking" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "journeyId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "providerName" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "scheduledFor" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ServiceBooking_journeyId_fkey" FOREIGN KEY ("journeyId") REFERENCES "PurchaseJourney" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "RealtorProfile_userId_key" ON "RealtorProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceArea_realtorId_neighbourhood_key" ON "ServiceArea"("realtorId", "neighbourhood");

-- CreateIndex
CREATE UNIQUE INDEX "AvailabilityWindow_realtorId_dayOfWeek_key" ON "AvailabilityWindow"("realtorId", "dayOfWeek");

-- CreateIndex
CREATE UNIQUE INDEX "Listing_slug_key" ON "Listing"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Listing_fakeMlsNumber_key" ON "Listing"("fakeMlsNumber");

-- CreateIndex
CREATE INDEX "Showing_buyerId_idx" ON "Showing"("buyerId");

-- CreateIndex
CREATE INDEX "Showing_realtorId_idx" ON "Showing"("realtorId");

-- CreateIndex
CREATE INDEX "Showing_status_idx" ON "Showing"("status");

-- CreateIndex
CREATE INDEX "MatchAttempt_showingId_idx" ON "MatchAttempt"("showingId");

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseJourney_showingId_key" ON "PurchaseJourney"("showingId");

-- CreateIndex
CREATE INDEX "JourneyTask_journeyId_idx" ON "JourneyTask"("journeyId");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceBooking_journeyId_kind_key" ON "ServiceBooking"("journeyId", "kind");
