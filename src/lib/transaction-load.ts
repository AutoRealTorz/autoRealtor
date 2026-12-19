import { prisma } from "@/lib/db";

export async function loadTransactionWorkspace(fileId: string) {
  return prisma.transactionFile.findUnique({
    where: { id: fileId },
    include: {
      buyer: true,
      realtor: { include: { user: true } },
      conditions: { orderBy: { sortOrder: "asc" } },
      documents: { include: { audits: true }, orderBy: { createdAt: "desc" } },
      referrals: { include: { partner: true }, orderBy: { createdAt: "desc" } },
      signatures: { orderBy: { signedAt: "asc" } },
    },
  });
}
