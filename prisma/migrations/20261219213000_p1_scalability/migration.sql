-- CreateTable
CREATE TABLE "OutboxJob" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kind" TEXT NOT NULL,
    "payloadJson" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 8,
    "availableAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastError" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "processedAt" DATETIME
);

CREATE INDEX "OutboxJob_status_availableAt_idx" ON "OutboxJob"("status", "availableAt");
CREATE INDEX "OutboxJob_kind_status_idx" ON "OutboxJob"("kind", "status");

CREATE INDEX "RealtorProfile_active_idx" ON "RealtorProfile"("active");
CREATE INDEX "ServiceArea_neighbourhood_idx" ON "ServiceArea"("neighbourhood");

CREATE INDEX "Listing_status_price_idx" ON "Listing"("status", "price");
CREATE INDEX "Listing_status_city_idx" ON "Listing"("status", "city");
CREATE INDEX "Listing_status_neighbourhood_idx" ON "Listing"("status", "neighbourhood");
CREATE INDEX "Listing_status_propertyType_idx" ON "Listing"("status", "propertyType");
CREATE INDEX "Listing_status_listedAt_idx" ON "Listing"("status", "listedAt");
CREATE INDEX "Listing_lat_lng_idx" ON "Listing"("lat", "lng");
CREATE INDEX "Listing_featured_status_idx" ON "Listing"("featured", "status");
CREATE INDEX "Listing_beds_idx" ON "Listing"("beds");
CREATE INDEX "Listing_baths_idx" ON "Listing"("baths");

CREATE INDEX "Showing_startsAt_idx" ON "Showing"("startsAt");
CREATE INDEX "Showing_status_startsAt_idx" ON "Showing"("status", "startsAt");
CREATE INDEX "Showing_status_offerExpiresAt_idx" ON "Showing"("status", "offerExpiresAt");
CREATE INDEX "Showing_realtorId_status_startsAt_idx" ON "Showing"("realtorId", "status", "startsAt");
CREATE INDEX "Showing_listingId_idx" ON "Showing"("listingId");
CREATE INDEX "Showing_neighbourhood_status_idx" ON "Showing"("neighbourhood", "status");
CREATE INDEX "Showing_buyerId_startsAt_idx" ON "Showing"("buyerId", "startsAt");

CREATE INDEX "MatchAttempt_realtorId_outcome_idx" ON "MatchAttempt"("realtorId", "outcome");
CREATE INDEX "ServiceBooking_updatedAt_idx" ON "ServiceBooking"("updatedAt");
CREATE INDEX "SavedSearch_active_alertFrequency_lastRunAt_idx" ON "SavedSearch"("active", "alertFrequency", "lastRunAt");
CREATE INDEX "AlertHit_listingId_idx" ON "AlertHit"("listingId");
CREATE INDEX "TransactionFile_status_updatedAt_idx" ON "TransactionFile"("status", "updatedAt");
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");
CREATE INDEX "AuditLog_actorId_createdAt_idx" ON "AuditLog"("actorId", "createdAt");
CREATE INDEX "PurchaseJourney_buyerId_createdAt_idx" ON "PurchaseJourney"("buyerId", "createdAt");
CREATE INDEX "PurchaseJourney_realtorId_createdAt_idx" ON "PurchaseJourney"("realtorId", "createdAt");
