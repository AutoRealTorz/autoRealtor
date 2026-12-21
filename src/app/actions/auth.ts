"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { createSession, hashPassword, invalidateSession, verifyPasswordOrDummy } from "@/lib/auth";
import { findUserByClaimToken, findUserByResetToken, issueResetToken, resetUrl } from "@/lib/account-claim";
import { emailVerifyUrl, resolveAppUrl } from "@/lib/app-url";
import { WWREI_TEXT } from "@/lib/copy";
import { prisma } from "@/lib/db";
import { isDemoModeEnabled } from "@/lib/demo-mode";
import { homeForRole, isRole, safeNext } from "@/lib/domain";
import { passwordPolicyError } from "@/lib/password-policy";
import { consumeEmailVerifyToken, issueEmailVerifyToken } from "@/lib/email-verification";
import { isResendConfigured } from "@/lib/messaging/resend";
import { enqueueTransactional } from "@/lib/outbox";
import { renderEmailVerification, renderPasswordReset } from "@/lib/messaging/templates";
import { clientIdentity, consumeRateLimit, honeypotTripped, verifyBotCheck } from "@/lib/rate-limit";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/lib/sample-data";
import { newUnsubscribeToken } from "@/lib/tokens";

function loginTarget(next: string | null, error: string, extra?: Record<string, string>) {
  const params = new URLSearchParams({ error, ...extra });
  if (next) params.set("next", next);
  return `/login?${params.toString()}`;
}

function isUniqueConflict(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

function isDemoShortcutLogin(email: string, password: string): boolean {
  if (!isDemoModeEnabled()) return false;
  if (password !== DEMO_PASSWORD) return false;
  return DEMO_ACCOUNTS.some((account) => account.email === email);
}

const GENERIC_AUTH_ERROR = "Those credentials do not match an account.";
const GENERIC_REGISTER_ERROR = "Unable to create that account. Try signing in, or use a different email.";
const UNVERIFIED_LOGIN_ERROR = "Verify your email before signing in. Check your inbox, or resend the verification link.";

async function sendVerificationEmail(user: { id: string; email: string; name: string; phone: string | null }, token: string) {
  const origin = await resolveAppUrl();
  await enqueueTransactional({
    userId: user.id,
    email: user.email,
    phone: user.phone,
    rendered: renderEmailVerification({
      buyerFirstName: user.name.split(" ")[0] ?? user.name,
      listingAddress: "",
      preferredTimes: "",
      brokerage: "Keller Williams Select Realty",
      verifyUrl: emailVerifyUrl(token, origin),
    }),
  });
  if (isDemoModeEnabled() && !isResendConfigured()) {
    console.info(`[demo-email] verify ${emailVerifyUrl(token, origin)}`);
  }
}

export async function login(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));
  const demoShortcut = isDemoShortcutLogin(email, password);
  if (honeypotTripped(formData) || (!demoShortcut && !(await verifyBotCheck(formData)))) {
    redirect(loginTarget(next, GENERIC_AUTH_ERROR));
  }
  const headerList = await headers();
  const limited = await consumeRateLimit("login", `${clientIdentity(headerList)}:${email}`);
  if (!limited.allowed) {
    redirect(loginTarget(next, "Too many sign-in attempts. Wait a few minutes and try again."));
  }

  const user = await prisma.user.findUnique({ where: { email } });
  const valid = await verifyPasswordOrDummy(password, user?.passwordHash);
  if (!user || !valid || !isRole(user.role) || !user.active) {
    redirect(loginTarget(next, GENERIC_AUTH_ERROR));
  }
  if (!user.emailVerifiedAt) {
    redirect(loginTarget(next, UNVERIFIED_LOGIN_ERROR, { unverified: "1" }));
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
  await invalidateSession();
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
  const passwordError = passwordPolicyError(password);
  if (passwordError) {
    redirect("/register?error=" + encodeURIComponent(passwordError));
  }
  if (formData.get("wwrei") !== "on") {
    redirect(
      "/register?error=" +
        encodeURIComponent("Acknowledge the Working With the Real Estate Industry disclosure to create a buyer account."),
    );
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    redirect("/register?error=" + encodeURIComponent(GENERIC_REGISTER_ERROR));
  }

  let demoToken = "";
  try {
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash: await hashPassword(password),
        role: "BUYER",
        unsubscribeToken: newUnsubscribeToken(),
        emailVerifiedAt: null,
      },
    });
    await prisma.consentRecord.create({
      data: {
        userId: user.id,
        kind: "WWREI",
        channel: "WEB",
        consentType: "EXPRESS",
        source: "REGISTRATION",
        purpose: "AGENCY",
        textShown: WWREI_TEXT,
      },
    });
    const token = await issueEmailVerifyToken(user.id);
    await sendVerificationEmail(user, token);
    if (isDemoModeEnabled() && !isResendConfigured()) {
      demoToken = token;
    }
  } catch (error) {
    if (isUniqueConflict(error)) {
      redirect("/register?error=" + encodeURIComponent(GENERIC_REGISTER_ERROR));
    }
    throw error;
  }
  const params = new URLSearchParams({ sent: "1" });
  if (demoToken) params.set("demoToken", demoToken);
  redirect(`/verify-email?${params.toString()}`);
}

export async function verifyEmail(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const user = await consumeEmailVerifyToken(token);
  if (!user || !isRole(user.role)) {
    redirect("/verify-email?error=" + encodeURIComponent("That verification link is not valid or has expired."));
  }
  await createSession({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    sessionVersion: user.sessionVersion,
  });
  redirect(user.role === "BUYER" ? "/buyer?verified=1" : homeForRole(user.role));
}

export async function resendEmailVerification(formData: FormData) {
  if (honeypotTripped(formData) || !(await verifyBotCheck(formData))) {
    redirect("/verify-email?sent=1");
  }
  const headerList = await headers();
  const limited = await consumeRateLimit("emailVerifyResend", clientIdentity(headerList));
  if (!limited.allowed) {
    redirect("/verify-email?error=" + encodeURIComponent("Too many verification emails. Wait a few minutes and try again."));
  }
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const user = email ? await prisma.user.findUnique({ where: { email } }) : null;
  if (user && !user.emailVerifiedAt && user.active) {
    const token = await issueEmailVerifyToken(user.id);
    await sendVerificationEmail(user, token);
  }
  redirect("/verify-email?sent=1");
}

export async function claimAccount(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const headerList = await headers();
  const limited = await consumeRateLimit("claimAccount", `${clientIdentity(headerList)}:${token.slice(0, 12)}`);
  if (!limited.allowed) {
    redirect(`/claim/${encodeURIComponent(token)}?error=` + encodeURIComponent("Too many claim attempts. Wait a few minutes and try again."));
  }
  const passwordError = passwordPolicyError(password);
  if (passwordError) {
    redirect(`/claim/${encodeURIComponent(token)}?error=` + encodeURIComponent(passwordError));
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
      emailVerifyTokenHash: null,
      emailVerifyTokenExpiresAt: null,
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
    await enqueueTransactional({
      userId: user.id,
      email: user.email,
      phone: user.phone,
      rendered: renderPasswordReset({
        buyerFirstName: user.name.split(" ")[0] ?? user.name,
        listingAddress: "",
        preferredTimes: "",
        brokerage: "Keller Williams Select Realty",
        resetUrl: resetUrl(token, await resolveAppUrl()),
      }),
    });
  }
  redirect("/reset-password?sent=1");
}

export async function resetPassword(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const passwordError = passwordPolicyError(password);
  if (passwordError) {
    redirect(`/reset-password/${encodeURIComponent(token)}?error=` + encodeURIComponent(passwordError));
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
