import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { assertAuthSecret } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isDemoModeEnabled } from "@/lib/demo-mode";
import { renderPhoneOtp } from "@/lib/messaging/templates";
import {
  checkTwilioVerify,
  isPhoneVerificationRequired,
  isTwilioConfigured,
  isTwilioVerifyConfigured,
  sendTwilioSms,
  startTwilioVerify,
} from "@/lib/messaging/twilio";
import { enqueueTransactional } from "@/lib/outbox";
import { normalizePhoneE164 } from "@/lib/phone";
import {
  PHONE_OTP_MAX_ATTEMPTS,
  PHONE_OTP_TTL_MS,
  PHONE_PROOF_TTL_MS,
  hashToken,
} from "@/lib/tokens";

const GENERIC_OTP_ERROR = "That verification code is not valid.";

export function newPhoneOtpCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export function hashPhoneOtp(phone: string, code: string): string {
  return hashToken(`${phone}:${code}`);
}

export function issuePhoneProof(phone: string, now = Date.now()): string {
  const expiresAt = now + PHONE_PROOF_TTL_MS;
  const payload = `${phone}.${expiresAt}`;
  const signature = createHmac("sha256", assertAuthSecret()).update(payload).digest("hex");
  return `${payload}.${signature}`;
}

export function verifyPhoneProof(proof: string, phone: string, now = Date.now()): boolean {
  const parts = proof.split(".");
  if (parts.length !== 3) return false;
  const [proofPhone, expiresRaw, signature] = parts;
  if (!proofPhone || !expiresRaw || !signature || proofPhone !== phone) return false;
  const expiresAt = Number(expiresRaw);
  if (!Number.isFinite(expiresAt) || expiresAt <= now) return false;
  const expected = createHmac("sha256", assertAuthSecret()).update(`${proofPhone}.${expiresRaw}`).digest("hex");
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function phoneVerificationStatus() {
  return {
    required: isPhoneVerificationRequired(),
    twilioConfigured: isTwilioConfigured(),
  };
}

async function recordDemoOtp(input: { userId?: string | null; email?: string | null; phone: string; code: string }) {
  const rendered = renderPhoneOtp(input.code);
  console.info(`[demo-sms] ${input.phone} ${rendered.smsBody}`);
  if (input.userId && input.email) {
    await enqueueTransactional({
      userId: input.userId,
      email: input.email,
      phone: input.phone,
      rendered,
    });
  }
}

export async function sendPhoneOtp(input: {
  phone: string;
  userId?: string | null;
  email?: string | null;
}): Promise<{ ok: true; demoCode?: string } | { ok: false; error: string }> {
  const phone = normalizePhoneE164(input.phone);
  if (!phone) return { ok: false, error: "Enter a mobile number with at least 10 digits." };

  await prisma.phoneVerificationCode.updateMany({
    where: { phone, consumedAt: null },
    data: { consumedAt: new Date() },
  });

  if (isTwilioVerifyConfigured()) {
    await prisma.phoneVerificationCode.create({
      data: {
        userId: input.userId ?? null,
        phone,
        codeHash: hashPhoneOtp(phone, "twilio-verify"),
        expiresAt: new Date(Date.now() + PHONE_OTP_TTL_MS),
      },
    });
    await startTwilioVerify(phone);
    return { ok: true };
  }

  const code = newPhoneOtpCode();
  await prisma.phoneVerificationCode.create({
    data: {
      userId: input.userId ?? null,
      phone,
      codeHash: hashPhoneOtp(phone, code),
      expiresAt: new Date(Date.now() + PHONE_OTP_TTL_MS),
    },
  });

  if (isTwilioConfigured()) {
    await sendTwilioSms({
      to: phone,
      body: renderPhoneOtp(code).smsBody,
    });
    return { ok: true };
  }

  await recordDemoOtp({ userId: input.userId, email: input.email, phone, code });
  return isDemoModeEnabled() ? { ok: true, demoCode: code } : { ok: true };
}

export async function verifyPhoneOtp(input: {
  phone: string;
  code: string;
  userId?: string | null;
}): Promise<{ ok: true; phone: string; proof: string } | { ok: false; error: string }> {
  const phone = normalizePhoneE164(input.phone);
  const code = input.code.trim();
  if (!phone) return { ok: false, error: "Enter a mobile number with at least 10 digits." };
  if (!/^\d{6}$/.test(code)) return { ok: false, error: GENERIC_OTP_ERROR };

  const challenge = await prisma.phoneVerificationCode.findFirst({
    where: { phone, consumedAt: null },
    orderBy: { createdAt: "desc" },
  });
  if (!challenge || challenge.expiresAt.getTime() <= Date.now()) {
    return { ok: false, error: GENERIC_OTP_ERROR };
  }
  if (challenge.attempts >= PHONE_OTP_MAX_ATTEMPTS) {
    await prisma.phoneVerificationCode.update({
      where: { id: challenge.id },
      data: { consumedAt: new Date() },
    });
    return { ok: false, error: "Too many attempts. Request a new code." };
  }

  const updated = await prisma.phoneVerificationCode.update({
    where: { id: challenge.id },
    data: { attempts: { increment: 1 } },
  });

  let matched = false;
  if (isTwilioVerifyConfigured()) {
    matched = await checkTwilioVerify({ to: phone, code });
  } else {
    const expected = Buffer.from(updated.codeHash);
    const actual = Buffer.from(hashPhoneOtp(phone, code));
    matched = expected.length === actual.length && timingSafeEqual(expected, actual);
  }

  if (!matched) {
    if (updated.attempts >= PHONE_OTP_MAX_ATTEMPTS) {
      await prisma.phoneVerificationCode.update({
        where: { id: challenge.id },
        data: { consumedAt: new Date() },
      });
      return { ok: false, error: "Too many attempts. Request a new code." };
    }
    return { ok: false, error: GENERIC_OTP_ERROR };
  }

  await prisma.phoneVerificationCode.update({
    where: { id: challenge.id },
    data: { consumedAt: new Date() },
  });

  const userId = input.userId ?? challenge.userId;
  if (userId) {
    await prisma.user.update({
      where: { id: userId },
      data: { phone, phoneVerifiedAt: new Date() },
    });
  }

  return { ok: true, phone, proof: issuePhoneProof(phone) };
}

export async function buyerNeedsPhoneVerification(input: {
  phone: string | null | undefined;
  phoneVerifiedAt: Date | null | undefined;
  submittedPhone: string;
}): Promise<boolean> {
  if (!isPhoneVerificationRequired()) return false;
  const submitted = normalizePhoneE164(input.submittedPhone);
  if (!submitted) return true;
  if (input.phoneVerifiedAt && input.phone && normalizePhoneE164(input.phone) === submitted) {
    return false;
  }
  return true;
}
