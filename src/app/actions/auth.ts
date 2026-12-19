"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { createSession, clearSession, hashPassword, verifyPassword } from "@/lib/auth";
import { findUserByClaimToken, findUserByResetToken, issueResetToken, resetUrl } from "@/lib/account-claim";
import { prisma } from "@/lib/db";
import { homeForRole, isRole, safeNext } from "@/lib/domain";
import { getMessagingAdapter } from "@/lib/messaging/adapter";
import { renderPasswordReset } from "@/lib/messaging/templates";
import { clientIdentity, consumeRateLimit, honeypotTripped, verifyBotCheck } from "@/lib/rate-limit";
import { newUnsubscribeToken } from "@/lib/tokens";

function loginTarget(next: string | null, error: string) {
  const params = new URLSearchParams({ error });
  if (next) params.set("next", next);
  return `/login?${params.toString()}`;
}

function isUniqueConflict(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

const GENERIC_AUTH_ERROR = "Those credentials do not match an account.";
const GENERIC_REGISTER_ERROR = "Unable to create that account. Try signing in, or use a different email.";

export async function login(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));
  if (honeypotTripped(formData) || !(await verifyBotCheck(formData))) {
    redirect(loginTarget(next, GENERIC_AUTH_ERROR));
  }
  const headerList = await headers();
  const limited = await consumeRateLimit("login", `${clientIdentity(headerList)}:${email}`);
  if (!limited.allowed) {
    redirect(loginTarget(next, "Too many sign-in attempts. Wait a few minutes and try again."));
  }

  const user = await prisma.user.findUnique({ where: { email } });
  const valid = user ? await verifyPassword(password, user.passwordHash) : false;
  if (!user || !valid || !isRole(user.role) || !user.active || !user.emailVerifiedAt) {
    redirect(loginTarget(next, GENERIC_AUTH_ERROR));
  }
  await createSession({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    sessionVersion: user.sessionVersion,
  });
  redirect(next ?? homeForRole(user.role));
}

export async function logout() {
  await clearSession();
  redirect("/");
}

export async function register(formData: FormData) {
  if (honeypotTripped(formData) || !(await verifyBotCheck(formData))) {
    redirect("/register?error=" + encodeURIComponent(GENERIC_REGISTER_ERROR));
  }
  const headerList = await headers();
  const limited = await consumeRateLimit("register", clientIdentity(headerList));
  if (!limited.allowed) {
    redirect("/register?error=" + encodeURIComponent("Too many registration attempts. Wait a few minutes and try again."));
  }

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (name.length < 2 || name.length > 80) {
    redirect("/register?error=" + encodeURIComponent("Enter your name."));
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    redirect("/register?error=" + encodeURIComponent("Enter a valid email."));
  }
  if (password.length < 8 || password.length > 72) {
    redirect("/register?error=" + encodeURIComponent("Use a password between 8 and 72 characters."));
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    redirect("/register?error=" + encodeURIComponent(GENERIC_REGISTER_ERROR));
  }

  try {
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash: await hashPassword(password),
        role: "BUYER",
        unsubscribeToken: newUnsubscribeToken(),
        emailVerifiedAt: new Date(),
      },
    });
    await createSession({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: "BUYER",
      sessionVersion: user.sessionVersion,
    });
  } catch (error) {
    if (isUniqueConflict(error)) {
      redirect("/register?error=" + encodeURIComponent(GENERIC_REGISTER_ERROR));
    }
    throw error;
  }
  redirect("/buyer");
}

export async function claimAccount(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  if (password.length < 8 || password.length > 72) {
    redirect(`/claim/${token}?error=` + encodeURIComponent("Use a password between 8 and 72 characters."));
  }
  const user = await findUserByClaimToken(token);
  if (!user) {
    redirect("/claim/invalid");
  }
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await hashPassword(password),
      emailVerifiedAt: new Date(),
      claimTokenHash: null,
      claimTokenExpiresAt: null,
      sessionVersion: { increment: 1 },
    },
  });
  await createSession({
    userId: updated.id,
    email: updated.email,
    name: updated.name,
    role: "BUYER",
    sessionVersion: updated.sessionVersion,
  });
  redirect("/buyer?claimed=1");
}

export async function requestPasswordReset(formData: FormData) {
  if (honeypotTripped(formData) || !(await verifyBotCheck(formData))) {
    redirect("/reset-password?sent=1");
  }
  const headerList = await headers();
  const limited = await consumeRateLimit("passwordReset", clientIdentity(headerList));
  if (!limited.allowed) {
    redirect("/reset-password?error=" + encodeURIComponent("Too many reset requests. Wait a few minutes and try again."));
  }
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const user = email ? await prisma.user.findUnique({ where: { email } }) : null;
  if (user?.emailVerifiedAt && user.active) {
    const token = await issueResetToken(user.id);
    await getMessagingAdapter().sendTransactional({
      userId: user.id,
      email: user.email,
      phone: user.phone,
      rendered: renderPasswordReset({
        buyerFirstName: user.name.split(" ")[0] ?? user.name,
        listingAddress: "",
        preferredTimes: "",
        brokerage: "Keller Williams Select Realty",
        resetUrl: resetUrl(token),
      }),
    });
  }
  redirect("/reset-password?sent=1");
}

export async function resetPassword(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  if (password.length < 8 || password.length > 72) {
    redirect(`/reset-password/${token}?error=` + encodeURIComponent("Use a password between 8 and 72 characters."));
  }
  const user = await findUserByResetToken(token);
  if (!user) {
    redirect("/reset-password?error=" + encodeURIComponent("That reset link is not valid."));
  }
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await hashPassword(password),
      resetTokenHash: null,
      resetTokenExpiresAt: null,
      sessionVersion: { increment: 1 },
    },
  });
  redirect("/login?reset=1");
}
