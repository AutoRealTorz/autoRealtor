-- AlterTable
ALTER TABLE "User" ADD COLUMN "unsubscribeToken" TEXT;
UPDATE "User" SET "unsubscribeToken" = lower(hex(randomblob(16))) WHERE "unsubscribeToken" IS NULL;

-- AlterTable
ALTER TABLE "Showing" ADD COLUMN "offerExpiresAt" DATETIME;
ALTER TABLE "Showing" ADD COLUMN "bookedInShowingTimeAt" DATETIME;

-- AlterTable
ALTER TABLE "MatchAttempt" ADD COLUMN "offeredAt" DATETIME;
ALTER TABLE "MatchAttempt" ADD COLUMN "expiresAt" DATETIME;

-- AlterTable
ALTER TABLE "ConsentRecord" ADD COLUMN "consentType" TEXT NOT NULL DEFAULT 'EXPRESS';
ALTER TABLE "ConsentRecord" ADD COLUMN "source" TEXT NOT NULL DEFAULT 'PORTAL';
ALTER TABLE "ConsentRecord" ADD COLUMN "purpose" TEXT NOT NULL DEFAULT 'MARKETING';
ALTER TABLE "ConsentRecord" ADD COLUMN "expiresAt" DATETIME;
ALTER TABLE "ConsentRecord" ADD COLUMN "withdrawnAt" DATETIME;

-- CreateTable
CREATE TABLE "SavedSearch" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "criteriaJson" TEXT NOT NULL,
    "alertFrequency" TEXT NOT NULL DEFAULT 'DAILY',
    "channel" TEXT NOT NULL DEFAULT 'EMAIL',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "lastRunAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SavedSearch_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AlertHit" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "savedSearchId" TEXT NOT NULL,
    "listingId" TEXT,
    "kind" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "delivered" BOOLEAN NOT NULL DEFAULT false,
    "blockedReason" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AlertHit_savedSearchId_fkey" FOREIGN KEY ("savedSearchId") REFERENCES "SavedSearch" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AlertHit_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "TransactionFile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "journeyId" TEXT NOT NULL,
    "buyerId" TEXT NOT NULL,
    "realtorId" TEXT,
    "listingId" TEXT,
    "addressLabel" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "wwreiAcknowledgedAt" DATETIME,
    "wwreiSignedName" TEXT,
    "bbaSignedAt" DATETIME,
    "bbaSignedName" TEXT,
    "rebateScheduleJson" TEXT NOT NULL,
    "rebateSignedAt" DATETIME,
    "brokerRebateApprovedAt" DATETIME,
    "brokerRebateApprovedBy" TEXT,
    "brokerRebateNote" TEXT,
    "fintracStatus" TEXT NOT NULL DEFAULT 'NOT_STARTED',
    "fintracVendorRef" TEXT,
    "fintracVerifiedAt" DATETIME,
    "fintracMethod" TEXT,
    "offerPrice" INTEGER,
    "depositAmount" INTEGER,
    "closingDate" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "TransactionFile_journeyId_fkey" FOREIGN KEY ("journeyId") REFERENCES "PurchaseJourney" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "TransactionFile_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "TransactionFile_realtorId_fkey" FOREIGN KEY ("realtorId") REFERENCES "RealtorProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "TransactionFile_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "OfferCondition" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "fileId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "dueAt" DATETIME,
    "completedAt" DATETIME,
    "notes" TEXT,
    "sortOrder" INTEGER NOT NULL,
    CONSTRAINT "OfferCondition_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "TransactionFile" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "TransactionDocument" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "fileId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "storageKey" TEXT NOT NULL,
    "uploadedById" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TransactionDocument_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "TransactionFile" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DocumentAudit" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "documentId" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DocumentAudit_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "TransactionDocument" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Partner" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kind" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "firm" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true
);

-- CreateTable
CREATE TABLE "PartnerReferral" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "fileId" TEXT NOT NULL,
    "partnerId" TEXT NOT NULL,
    "buyerId" TEXT NOT NULL,
    "consentText" TEXT NOT NULL,
    "consentedAt" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'REQUESTED',
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "PartnerReferral_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "TransactionFile" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PartnerReferral_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SignatureEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "fileId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "signedName" TEXT NOT NULL,
    "signedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actorId" TEXT NOT NULL,
    "textShown" TEXT NOT NULL,
    "ipAddress" TEXT,
    CONSTRAINT "SignatureEvent_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "TransactionFile" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "actorId" TEXT,
    "actorRole" TEXT,
    "eventType" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "summary" TEXT NOT NULL,
    "payloadJson" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AppSetting" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "value" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "User_unsubscribeToken_key" ON "User"("unsubscribeToken");

-- CreateIndex
CREATE INDEX "Showing_offerExpiresAt_idx" ON "Showing"("offerExpiresAt");

-- CreateIndex
CREATE INDEX "ConsentRecord_kind_idx" ON "ConsentRecord"("kind");

-- CreateIndex
CREATE INDEX "SavedSearch_userId_idx" ON "SavedSearch"("userId");

-- CreateIndex
CREATE INDEX "AlertHit_savedSearchId_createdAt_idx" ON "AlertHit"("savedSearchId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "TransactionFile_journeyId_key" ON "TransactionFile"("journeyId");

-- CreateIndex
CREATE INDEX "TransactionFile_buyerId_idx" ON "TransactionFile"("buyerId");

-- CreateIndex
CREATE INDEX "TransactionFile_realtorId_idx" ON "TransactionFile"("realtorId");

-- CreateIndex
CREATE INDEX "TransactionFile_status_idx" ON "TransactionFile"("status");

-- CreateIndex
CREATE INDEX "OfferCondition_fileId_idx" ON "OfferCondition"("fileId");

-- CreateIndex
CREATE INDEX "TransactionDocument_fileId_idx" ON "TransactionDocument"("fileId");

-- CreateIndex
CREATE INDEX "DocumentAudit_documentId_idx" ON "DocumentAudit"("documentId");

-- CreateIndex
CREATE INDEX "Partner_kind_idx" ON "Partner"("kind");

-- CreateIndex
CREATE INDEX "PartnerReferral_fileId_idx" ON "PartnerReferral"("fileId");

-- CreateIndex
CREATE INDEX "SignatureEvent_fileId_idx" ON "SignatureEvent"("fileId");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_eventType_idx" ON "AuditLog"("eventType");
