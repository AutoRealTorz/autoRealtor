"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { appendAudit, AUDIT_EVENT } from "@/lib/audit";
import {
  BBA_PREVIEW_TEXT,
  FINTRAC_STATUS,
  PARTNER_REFERRAL_CONSENT_TEXT,
  REBATE_SCHEDULE_TERMS,
  WWREI_ACCEPTANCE_TEXT,
  assertNoRawIdPayload,
  buildRebateSchedule,
  defaultConditionDueDates,
} from "@/lib/compliance";
import { prisma } from "@/lib/db";
import { ROLES } from "@/lib/domain";
import { getESignAdapter } from "@/lib/esign/adapter";
import { getFintracAdapter } from "@/lib/fintrac/adapter";
import { validateUploadedDocument } from "@/lib/documents";
import { DocumentStorageError, getDocumentStorage } from "@/lib/storage/adapter";

async function loadOwnedFile(fileId: string) {
  const session = await getSession();
  if (!session) return { session: null, file: null, allowed: false };
  const file = await prisma.transactionFile.findUnique({
    where: { id: fileId },
    include: { realtor: true },
  });
  if (!file) return { session, file: null, allowed: false };
  if (session.role === ROLES.ADMIN) return { session, file, allowed: true };
  if (session.role === ROLES.BUYER && file.buyerId === session.userId) return { session, file, allowed: true };
  if (session.role === ROLES.REALTOR) {
    const profile = await prisma.realtorProfile.findUnique({ where: { userId: session.userId } });
    if (profile && file.realtorId === profile.id) return { session, file, allowed: true };
  }
  return { session, file, allowed: false };
}

function filePath(sessionRole: string, fileId: string) {
  if (sessionRole === ROLES.REALTOR) return `/agent/transactions/${fileId}`;
  if (sessionRole === ROLES.ADMIN) return `/admin/compliance`;
  return `/buyer/transactions/${fileId}`;
}

export async function openTransactionFile(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login?next=/buyer");
  const journeyId = String(formData.get("journeyId") ?? "");
  const journey = await prisma.purchaseJourney.findUnique({
    where: { id: journeyId },
    include: { transaction: true },
  });
  if (!journey) redirect("/buyer");
  if (session.role === ROLES.BUYER && journey.buyerId !== session.userId) redirect("/buyer");
  if (session.role === ROLES.REALTOR) {
    const profile = await prisma.realtorProfile.findUnique({ where: { userId: session.userId } });
    if (!profile || journey.realtorId !== profile.id) redirect("/agent");
  }
  if (session.role !== ROLES.BUYER && session.role !== ROLES.REALTOR && session.role !== ROLES.ADMIN) {
    redirect("/");
  }

  let file = journey.transaction;
  if (!file) {
    const schedule = buildRebateSchedule(journey.price, journey.commissionRatePercent);
    file = await prisma.transactionFile.create({
      data: {
        journeyId: journey.id,
        buyerId: journey.buyerId,
        realtorId: journey.realtorId,
        listingId: journey.listingId,
        addressLabel: journey.addressLabel,
        rebateScheduleJson: JSON.stringify(schedule),
        offerPrice: journey.price,
        conditions: {
          create: defaultConditionDueDates().map((item) => ({
            kind: item.kind,
            label: item.label,
            dueAt: item.dueAt,
            sortOrder: item.sortOrder,
          })),
        },
      },
    });
  }

  redirect(filePath(session.role, file.id));
}

export async function signTransactionDocument(formData: FormData) {
  const fileId = String(formData.get("fileId") ?? "");
  const kind = String(formData.get("kind") ?? "");
  const signedName = String(formData.get("signedName") ?? "");
  const { session, file, allowed } = await loadOwnedFile(fileId);
  if (!session || !file || !allowed || session.role !== ROLES.BUYER) {
    redirect("/buyer");
  }
  if (kind !== "WWREI" && kind !== "BBA" && kind !== "REBATE_SCHEDULE") {
    redirect(`/buyer/transactions/${fileId}?error=${encodeURIComponent("Unknown agreement.")}`);
  }

  const textShown =
    kind === "WWREI" ? WWREI_ACCEPTANCE_TEXT : kind === "BBA" ? BBA_PREVIEW_TEXT : REBATE_SCHEDULE_TERMS.join(" ");
  const acceptance = await getESignAdapter().recordAcceptance({
    kind,
    signedName,
    textShown,
    actorId: session.userId,
  });

  await prisma.signatureEvent.create({
    data: {
      fileId,
      kind,
      signedName: acceptance.signedName,
      signedAt: acceptance.signedAt,
      actorId: session.userId,
      textShown,
    },
  });

  if (kind === "WWREI") {
    await prisma.transactionFile.update({
      where: { id: fileId },
      data: { wwreiAcknowledgedAt: acceptance.signedAt, wwreiSignedName: acceptance.signedName },
    });
    await appendAudit({
      actorId: session.userId,
      actorRole: session.role,
      eventType: AUDIT_EVENT.WWREI_ACCEPTED,
      entityType: "TransactionFile",
      entityId: fileId,
      summary: `${acceptance.signedName} accepted WWREI on the transaction file.`,
      payload: { signedAt: acceptance.signedAt.toISOString() },
    });
  } else if (kind === "BBA") {
    await prisma.transactionFile.update({
      where: { id: fileId },
      data: { bbaSignedAt: acceptance.signedAt, bbaSignedName: acceptance.signedName },
    });
    await appendAudit({
      actorId: session.userId,
      actorRole: session.role,
      eventType: AUDIT_EVENT.BBA_ACCEPTED,
      entityType: "TransactionFile",
      entityId: fileId,
      summary: `${acceptance.signedName} accepted the sample BBA with the rebate schedule attached.`,
      payload: { signedAt: acceptance.signedAt.toISOString() },
    });
  } else {
    await prisma.transactionFile.update({
      where: { id: fileId },
      data: { rebateSignedAt: acceptance.signedAt },
    });
    await appendAudit({
      actorId: session.userId,
      actorRole: session.role,
      eventType: AUDIT_EVENT.REBATE_SCHEDULE_ACCEPTED,
      entityType: "TransactionFile",
      entityId: fileId,
      summary: `${acceptance.signedName} accepted the written rebate schedule.`,
      payload: { signedAt: acceptance.signedAt.toISOString() },
    });
  }

  revalidatePath(`/buyer/transactions/${fileId}`);
  revalidatePath("/admin/compliance");
  redirect(`/buyer/transactions/${fileId}?signed=1`);
}

export async function updateOfferTracker(formData: FormData) {
  const fileId = String(formData.get("fileId") ?? "");
  const { session, file, allowed } = await loadOwnedFile(fileId);
  if (!session || !file || !allowed) redirect("/buyer");

  const offerPrice = Number(formData.get("offerPrice"));
  const depositAmount = Number(formData.get("depositAmount"));
  const closingDateRaw = String(formData.get("closingDate") ?? "");
  await prisma.transactionFile.update({
    where: { id: fileId },
    data: {
      offerPrice: Number.isFinite(offerPrice) && offerPrice > 0 ? Math.round(offerPrice) : file.offerPrice,
      depositAmount: Number.isFinite(depositAmount) && depositAmount >= 0 ? Math.round(depositAmount) : file.depositAmount,
      closingDate: /^\d{4}-\d{2}-\d{2}$/.test(closingDateRaw) ? new Date(`${closingDateRaw}T16:00:00.000Z`) : file.closingDate,
    },
  });
  revalidatePath(`/buyer/transactions/${fileId}`);
  revalidatePath(`/agent/transactions/${fileId}`);
}

export async function toggleCondition(formData: FormData) {
  const conditionId = String(formData.get("conditionId") ?? "");
  const condition = await prisma.offerCondition.findUnique({ where: { id: conditionId }, include: { file: true } });
  if (!condition) redirect("/buyer");
  const { session, allowed } = await loadOwnedFile(condition.fileId);
  if (!session || !allowed) redirect("/buyer");
  await prisma.offerCondition.update({
    where: { id: conditionId },
    data: { completedAt: condition.completedAt ? null : new Date() },
  });
  revalidatePath(`/buyer/transactions/${condition.fileId}`);
  revalidatePath(`/agent/transactions/${condition.fileId}`);
}

export async function uploadTransactionDocument(formData: FormData) {
  const fileId = String(formData.get("fileId") ?? "");
  const { session, file, allowed } = await loadOwnedFile(fileId);
  if (!session || !file || !allowed) redirect("/buyer");
  const upload = formData.get("document");
  const kind = String(formData.get("kind") ?? "OTHER");
  if (!(upload instanceof File) || upload.size === 0) {
    redirect(`${filePath(session.role, fileId)}?error=${encodeURIComponent("Choose a file to attach.")}`);
  }
  if (upload.size > 2_000_000) {
    redirect(`${filePath(session.role, fileId)}?error=${encodeURIComponent("Demo uploads are limited to 2 MB.")}`);
  }
  const bytes = Buffer.from(await upload.arrayBuffer());
  const validated = validateUploadedDocument({
    bytes,
    declaredType: upload.type || "",
    filename: upload.name,
  });
  if (!validated.ok) {
    redirect(`${filePath(session.role, fileId)}?error=${encodeURIComponent(validated.error)}`);
  }
  const storageKey = `${fileId}/${Date.now()}-${validated.filename}`;
  try {
    await getDocumentStorage().put(storageKey, bytes, validated.mimeType);
  } catch (error) {
    const message =
      error instanceof DocumentStorageError
        ? error.message
        : "The document vault could not store that file. Try again later, or email hello@gondova.ca.";
    redirect(`${filePath(session.role, fileId)}?error=${encodeURIComponent(message)}`);
  }
  const document = await prisma.transactionDocument.create({
    data: {
      fileId,
      name: validated.filename,
      kind,
      mimeType: validated.mimeType,
      sizeBytes: upload.size,
      storageKey,
      uploadedById: session.userId,
      audits: { create: { actorId: session.userId, action: "UPLOAD" } },
    },
  });
  await appendAudit({
    actorId: session.userId,
    actorRole: session.role,
    eventType: AUDIT_EVENT.DOCUMENT_UPLOAD,
    entityType: "TransactionDocument",
    entityId: document.id,
    summary: `${session.name} uploaded ${document.name} to the transaction vault.`,
    payload: { fileId, kind, sizeBytes: document.sizeBytes },
  });
  revalidatePath(`/buyer/transactions/${fileId}`);
  revalidatePath(`/agent/transactions/${fileId}`);
  redirect(filePath(session.role, fileId));
}

export async function requestPartnerReferral(formData: FormData) {
  const fileId = String(formData.get("fileId") ?? "");
  const partnerId = String(formData.get("partnerId") ?? "");
  const { session, file, allowed } = await loadOwnedFile(fileId);
  if (!session || !file || !allowed || session.role !== ROLES.BUYER) redirect("/buyer");
  if (formData.get("partnerConsent") !== "on") {
    redirect(`/buyer/transactions/${fileId}?error=${encodeURIComponent("Record explicit consent before sending a partner referral.")}`);
  }
  const partner = await prisma.partner.findUnique({ where: { id: partnerId } });
  if (!partner || !partner.active) {
    redirect(`/buyer/transactions/${fileId}?error=${encodeURIComponent("Choose a partner from the directory.")}`);
  }
  const referral = await prisma.partnerReferral.create({
    data: {
      fileId,
      partnerId,
      buyerId: session.userId,
      consentText: PARTNER_REFERRAL_CONSENT_TEXT,
      consentedAt: new Date(),
      status: "REQUESTED",
    },
  });
  await appendAudit({
    actorId: session.userId,
    actorRole: session.role,
    eventType: AUDIT_EVENT.PARTNER_REFERRAL_CONSENT,
    entityType: "PartnerReferral",
    entityId: referral.id,
    summary: `${session.name} consented to a referral to ${partner.firm}.`,
    payload: { partnerId, kind: partner.kind },
  });
  revalidatePath(`/buyer/transactions/${fileId}`);
  redirect(`/buyer/transactions/${fileId}?referred=1`);
}

export async function updateReferralStatus(formData: FormData) {
  const referralId = String(formData.get("referralId") ?? "");
  const status = String(formData.get("status") ?? "");
  const referral = await prisma.partnerReferral.findUnique({ where: { id: referralId } });
  if (!referral) redirect("/buyer");
  const { session, allowed } = await loadOwnedFile(referral.fileId);
  if (!session || !allowed) redirect("/buyer");
  if (!["REQUESTED", "CONTACTED", "BOOKED", "COMPLETED", "DECLINED"].includes(status)) {
    redirect(filePath(session.role, referral.fileId));
  }
  await prisma.partnerReferral.update({ where: { id: referralId }, data: { status } });
  revalidatePath(`/buyer/transactions/${referral.fileId}`);
  revalidatePath(`/agent/transactions/${referral.fileId}`);
}

export async function approveBrokerRebate(formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== ROLES.ADMIN) redirect("/login?next=/admin/compliance");
  const fileId = String(formData.get("fileId") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 280);
  const file = await prisma.transactionFile.findUnique({ where: { id: fileId } });
  if (!file) redirect("/admin/compliance");
  if (!file.bbaSignedAt || !file.rebateSignedAt) {
    redirect("/admin/compliance?error=" + encodeURIComponent("BBA and the written rebate schedule must be signed before broker approval."));
  }
  await prisma.transactionFile.update({
    where: { id: fileId },
    data: {
      brokerRebateApprovedAt: new Date(),
      brokerRebateApprovedBy: session.name,
      brokerRebateNote: note || "Broker approved the written rebate schedule in this demo.",
    },
  });
  await prisma.purchaseJourney.update({
    where: { id: file.journeyId },
    data: { cashbackStatus: "APPROVED" },
  });
  await appendAudit({
    actorId: session.userId,
    actorRole: session.role,
    eventType: AUDIT_EVENT.BROKER_REBATE_APPROVAL,
    entityType: "TransactionFile",
    entityId: fileId,
    summary: `${session.name} approved the rebate for ${file.addressLabel}.`,
    payload: { note },
  });
  revalidatePath("/admin/compliance");
  redirect("/admin/compliance?approved=1");
}

export async function recordFintracStatus(formData: FormData) {
  const session = await getSession();
  if (!session || (session.role !== ROLES.ADMIN && session.role !== ROLES.REALTOR)) {
    redirect("/login");
  }
  const fileId = String(formData.get("fileId") ?? "");
  const payload = Object.fromEntries(formData.entries());
  try {
    assertNoRawIdPayload(payload);
  } catch (error) {
    redirect("/admin/compliance?error=" + encodeURIComponent(error instanceof Error ? error.message : "Invalid FINTRAC payload."));
  }
  const file = await prisma.transactionFile.findUnique({ where: { id: fileId } });
  if (!file) redirect("/admin/compliance");
  if (session.role === ROLES.REALTOR) {
    const profile = await prisma.realtorProfile.findUnique({ where: { userId: session.userId } });
    if (!profile || file.realtorId !== profile.id) redirect("/agent");
  }

  const verification = await getFintracAdapter().startDemoVerification(fileId);
  await prisma.transactionFile.update({
    where: { id: fileId },
    data: {
      fintracStatus: verification.status || FINTRAC_STATUS.VERIFIED,
      fintracVendorRef: verification.vendorRef,
      fintracVerifiedAt: verification.verifiedAt,
      fintracMethod: verification.method,
    },
  });
  await appendAudit({
    actorId: session.userId,
    actorRole: session.role,
    eventType: AUDIT_EVENT.FINTRAC_STATUS,
    entityType: "TransactionFile",
    entityId: fileId,
    summary: `FINTRAC verification recorded for ${file.addressLabel} with vendor reference only.`,
    payload: { status: verification.status, vendorRef: verification.vendorRef, method: verification.method },
  });
  revalidatePath("/admin/compliance");
  revalidatePath(`/agent/transactions/${fileId}`);
  redirect(session.role === ROLES.ADMIN ? "/admin/compliance?fintrac=1" : `/agent/transactions/${fileId}?fintrac=1`);
}

export async function closeTransactionFile(formData: FormData) {
  const fileId = String(formData.get("fileId") ?? "");
  const { session, file, allowed } = await loadOwnedFile(fileId);
  if (!session || !file || !allowed) redirect("/buyer");
  if (session.role === ROLES.BUYER) {
    redirect(`/buyer/transactions/${fileId}?error=${encodeURIComponent("The agent or broker closes the transaction file.")}`);
  }
  await prisma.transactionFile.update({
    where: { id: fileId },
    data: { status: "CLOSED", closedAt: new Date() },
  });
  await prisma.purchaseJourney.updateMany({
    where: { id: file.journeyId, milestone: { in: ["SHOWING", "OFFER", "INSPECTION", "CLOSING"] } },
    data: { milestone: "CLOSING" },
  });
  revalidatePath(`/buyer/transactions/${fileId}`);
  revalidatePath(`/agent/transactions/${fileId}`);
  revalidatePath("/admin/compliance");
  redirect(filePath(session.role, fileId) + "?closed=1");
}
