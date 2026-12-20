import { getSession } from "@/lib/auth";
import { appendAudit, AUDIT_EVENT } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { documentDownloadHeaders } from "@/lib/documents";
import { ROLES } from "@/lib/domain";
import { getDocumentStorage, type StoredObject } from "@/lib/storage/adapter";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  const { id } = await context.params;
  if (!session) return new Response("Sign in to view this document.", { status: 401 });

  const document = await prisma.transactionDocument.findUnique({
    where: { id },
    include: { file: true },
  });
  if (!document) return new Response("Not found", { status: 404 });

  let allowed = session.role === ROLES.ADMIN || document.file.buyerId === session.userId;
  if (!allowed && session.role === ROLES.REALTOR) {
    const profile = await prisma.realtorProfile.findUnique({ where: { userId: session.userId } });
    allowed = Boolean(profile && document.file.realtorId === profile.id);
  }
  if (!allowed) return new Response("Not found", { status: 404 });

  let stored: StoredObject | null = null;
  try {
    stored = await getDocumentStorage().get(document.storageKey);
  } catch {
    stored = null;
  }
  await prisma.documentAudit.create({
    data: { documentId: document.id, actorId: session.userId, action: "VIEW" },
  });
  await appendAudit({
    actorId: session.userId,
    actorRole: session.role,
    eventType: AUDIT_EVENT.DOCUMENT_VIEW,
    entityType: "TransactionDocument",
    entityId: document.id,
    summary: `${session.name} viewed ${document.name}.`,
    payload: { fileId: document.fileId },
  });

  if (!stored) {
    return new Response(
      `This demo vault could not retrieve the stored file. Metadata only.\n\n${document.name}\n${document.kind}\n${document.sizeBytes} bytes\n\nUploads on the live demo may be temporary. Email hello@gondova.ca if you need help.`,
      {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "X-Content-Type-Options": "nosniff",
          "Content-Disposition": `attachment; filename="document.txt"`,
        },
      },
    );
  }

  return new Response(new Uint8Array(stored.bytes), {
    headers: documentDownloadHeaders(document.name, document.mimeType),
  });
}
