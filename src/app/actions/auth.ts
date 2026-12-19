"use server";

import { redirect } from "next/navigation";
import { createSession, clearSession, hashPassword, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { homeForRole, isRole, safeNext } from "@/lib/domain";
import { newUnsubscribeToken } from "@/lib/tokens";

function loginTarget(next: string | null, error: string) {
  const params = new URLSearchParams({ error });
  if (next) params.set("next", next);
  return `/login?${params.toString()}`;
}

export async function login(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));
  const user = await prisma.user.findUnique({ where: { email } });
  const valid = user ? await verifyPassword(password, user.passwordHash) : false;
  if (!user || !valid || !isRole(user.role)) {
    redirect(loginTarget(next, "Those credentials do not match an account."));
  }
  await createSession({ userId: user.id, email: user.email, name: user.name, role: user.role });
  redirect(next ?? homeForRole(user.role));
}

export async function logout() {
  await clearSession();
  redirect("/");
}

export async function register(formData: FormData) {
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
    redirect("/register?error=" + encodeURIComponent("An account with that email already exists."));
  }

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash: await hashPassword(password),
      role: "BUYER",
      unsubscribeToken: newUnsubscribeToken(),
    },
  });
  await createSession({ userId: user.id, email: user.email, name: user.name, role: "BUYER" });
  redirect("/buyer");
}
