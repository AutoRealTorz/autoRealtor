import { prisma } from "@/lib/db";
import { EMAIL_VERIFY_TOKEN_TTL_MS, hashToken, newClaimToken } from "@/lib/tokens";

export async function issueEmailVerifyToken(userId: string): Promise<string> {
  const token = newClaimToken();
  await prisma.user.update({
    where: { id: userId },
    data: {
      emailVerifyTokenHash: hashToken(token),
      emailVerifyTokenExpiresAt: new Date(Date.now() + EMAIL_VERIFY_TOKEN_TTL_MS),
    },
  });
  return token;
}

export async function findUserByEmailVerifyToken(token: string) {
  if (!token) return null;
  const user = await prisma.user.findUnique({ where: { emailVerifyTokenHash: hashToken(token) } });
  if (!user || !user.emailVerifyTokenExpiresAt || user.emailVerifyTokenExpiresAt.getTime() <= Date.now()) {
    return null;
  }
  return user;
}

export async function consumeEmailVerifyToken(token: string) {
  const user = await findUserByEmailVerifyToken(token);
  if (!user || !user.active) return null;
  return prisma.user.update({
    where: { id: user.id },
    data: {
      emailVerifiedAt: new Date(),
      emailVerifyTokenHash: null,
      emailVerifyTokenExpiresAt: null,
      sessionVersion: { increment: 1 },
    },
  });
}
