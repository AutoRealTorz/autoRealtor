-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_PurchaseJourney" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "buyerId" TEXT NOT NULL,
    "realtorId" TEXT,
    "showingId" TEXT,
    "listingId" TEXT,
    "addressLabel" TEXT NOT NULL,
    "neighbourhood" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "commissionRatePercent" REAL NOT NULL DEFAULT 2,
    "milestone" TEXT NOT NULL DEFAULT 'SHOWING',
    "cashbackStatus" TEXT NOT NULL DEFAULT 'ESTIMATED',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PurchaseJourney_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PurchaseJourney_realtorId_fkey" FOREIGN KEY ("realtorId") REFERENCES "RealtorProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "PurchaseJourney_showingId_fkey" FOREIGN KEY ("showingId") REFERENCES "Showing" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "PurchaseJourney_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_PurchaseJourney" ("addressLabel", "buyerId", "cashbackStatus", "commissionRatePercent", "createdAt", "id", "listingId", "milestone", "neighbourhood", "price", "realtorId", "showingId")
SELECT "addressLabel", "buyerId", "cashbackStatus", CASE WHEN "commissionRatePercent" = 2.5 THEN 2 ELSE "commissionRatePercent" END, "createdAt", "id", "listingId", "milestone", "neighbourhood", "price", "realtorId", "showingId" FROM "PurchaseJourney";
DROP TABLE "PurchaseJourney";
ALTER TABLE "new_PurchaseJourney" RENAME TO "PurchaseJourney";
CREATE UNIQUE INDEX "PurchaseJourney_showingId_key" ON "PurchaseJourney"("showingId");
CREATE INDEX "PurchaseJourney_buyerId_createdAt_idx" ON "PurchaseJourney"("buyerId", "createdAt");
CREATE INDEX "PurchaseJourney_realtorId_createdAt_idx" ON "PurchaseJourney"("realtorId", "createdAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
