import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { prisma } from "@/lib/db";
import { isRole, type Role } from "@/lib/domain";

const COOKIE = "ar_session";
const WEEK_SECONDS = 60 * 60 * 24 * 14;
const DEFAULT_AUTH_SECRET = "dev-only-change-me-before-any-real-deployment";
const DUMMY_PASSWORD_HASH = "$2b$10$ntPcI5La./3akdzEpl7Cgu2d0cgTR8/4ZfhJfOEY/1HeXxXU/ABcW";

export type Session = {
  userId: string;
  email: string;
  name: string;
  role: Role;
  sessionVersion: number;
};

export function assertAuthSecret(value: string | undefined = process.env.AUTH_SECRET): string {
  if (!value) {
    throw new Error("AUTH_SECRET is missing. Copy .env.example to .env or run bash scripts/setup.sh.");
  }
  if (process.env.NODE_ENV === "production" && (value === DEFAULT_AUTH_SECRET || value.length < 16)) {
    throw new Error("AUTH_SECRET is missing or still set to the default value.");
  }
  return value;
}

function secretKey() {
  return new TextEncoder().encode(assertAuthSecret());
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, passwordHash: string) {
  return bcrypt.compare(password, passwordHash);
}

export async function verifyPasswordOrDummy(password: string, passwordHash: string | null | undefined) {
  return bcrypt.compare(password, passwordHash || DUMMY_PASSWORD_HASH);
}

function sessionCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export async function createSession(session: Omit<Session, "sessionVersion"> & { sessionVersion?: number }) {
  const token = await new SignJWT({
    userId: session.userId,
    email: session.email,
    name: session.name,
    role: session.role,
    sessionVersion: session.sessionVersion ?? 0,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("14d")
    .sign(secretKey());

  const jar = await cookies();
  jar.set(COOKIE, token, sessionCookieOptions(WEEK_SECONDS));
}

export async function clearSession() {
  const jar = await cookies();
  jar.set(COOKIE, "", sessionCookieOptions(0));
}

export async function invalidateSession() {
  const session = await getSession();
  if (session) {
    await prisma.user.update({
      where: { id: session.userId },
      data: { sessionVersion: { increment: 1 } },
    });
  }
  await clearSession();
}

export async function getSession(): Promise<Session | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    if (
      typeof payload.userId !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.name !== "string" ||
      !isRole(payload.role)
    ) {
      return null;
    }
    const tokenVersion = typeof payload.sessionVersion === "number" ? payload.sessionVersion : 0;
    const user = await prisma.user.findUnique({ where: { id: payload.userId } });
    if (!user || !user.active || user.sessionVersion !== tokenVersion || !isRole(user.role)) {
      return null;
    }
    if (!user.emailVerifiedAt) {
      return null;
    }
    return {
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      sessionVersion: user.sessionVersion,
    };
  } catch {
    return null;
  }
}
