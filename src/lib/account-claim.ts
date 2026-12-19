import { prisma } from "@/lib/db";
import { CLAIM_TOKEN_TTL_MS, RESET_TOKEN_TTL_MS, hashToken, newClaimToken } from "@/lib/tokens";

export async function issueClaimToken(userId: string): Promise<string> {
  const token = newClaimToken();
  await prisma.user.update({
    where: { id: userId },
    data: {
      claimTokenHash: hashToken(token),
      claimTokenExpiresAt: new Date(Date.now() + CLAIM_TOKEN_TTL_MS),
    },
  });
  return token;
}

export async function issueResetToken(userId: string): Promise<string> {
  const token = newClaimToken();
  await prisma.user.update({
    where: { id: userId },
    data: {
      resetTokenHash: hashToken(token),
      resetTokenExpiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
    },
  });
  return token;
}

export function claimUrl(token: string, origin = ""): string {
  const path = `/claim/${token}`;
  return origin ? `${origin.replace(/\/$/, "")}${path}` : path;
}

export function resetUrl(token: string, origin = ""): string {
  const path = `/reset-password/${token}`;
  return origin ? `${origin.replace(/\/$/, "")}${path}` : path;
}

export async function findUserByClaimToken(token: string) {
  if (!token) return null;
  const user = await prisma.user.findUnique({ where: { claimTokenHash: hashToken(token) } });
  if (!user || !user.claimTokenExpiresAt || user.claimTokenExpiresAt.getTime() <= Date.now()) return null;
  return user;
}

export async function findUserByResetToken(token: string) {
  if (!token) return null;
  const user = await prisma.user.findUnique({ where: { resetTokenHash: hashToken(token) } });
  if (!user || !user.resetTokenExpiresAt || user.resetTokenExpiresAt.getTime() <= Date.now()) return null;
  return user;
}
