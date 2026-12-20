import { PrismaClient } from "@prisma/client";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { consumeEmailVerifyToken, findUserByEmailVerifyToken, issueEmailVerifyToken } from "./email-verification";
import { buildResendRequest, sendResendEmail } from "./messaging/resend";
import { renderEmailVerification } from "./messaging/templates";
import {
  buildTwilioSmsRequest,
  buildTwilioVerifyCheckRequest,
  buildTwilioVerifyStartRequest,
} from "./messaging/twilio";
import { hashPhoneOtp, issuePhoneProof, sendPhoneOtp, verifyPhoneOtp, verifyPhoneProof } from "./phone-otp";
import { normalizePhoneE164 } from "./phone";
import { resetRateLimitStore, verifyBotCheck } from "./rate-limit";
import { hashToken, newUnsubscribeToken } from "./tokens";

const prisma = new PrismaClient();

describe("signup and showing verification", () => {
  const stamp = Date.now();
  const createdIds: string[] = [];

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    resetRateLimitStore();
  });

  afterAll(async () => {
    if (createdIds.length > 0) {
      await prisma.phoneVerificationCode.deleteMany({ where: { userId: { in: createdIds } } });
      await prisma.message.deleteMany({ where: { userId: { in: createdIds } } });
      await prisma.user.deleteMany({ where: { id: { in: createdIds } } });
    }
    await prisma.$disconnect();
  });

  async function createBuyer(suffix: string) {
    const user = await prisma.user.create({
      data: {
        email: `verify-${suffix}-${stamp}@example.com`,
        passwordHash: "x",
        name: "Verify Buyer",
        role: "BUYER",
        unsubscribeToken: newUnsubscribeToken(),
        emailVerifiedAt: null,
      },
    });
    createdIds.push(user.id);
    return user;
  }

  it("issues a hashed 24-hour email verification token and consumes it once", async () => {
    const user = await createBuyer("token");
    const token = await issueEmailVerifyToken(user.id);
    const stored = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(stored.emailVerifyTokenHash).toBe(hashToken(token));
    expect(stored.emailVerifiedAt).toBeNull();
    expect(stored.emailVerifyTokenExpiresAt?.getTime()).toBeGreaterThan(Date.now() + 23 * 60 * 60 * 1000);

    const found = await findUserByEmailVerifyToken(token);
    expect(found?.id).toBe(user.id);

    const verified = await consumeEmailVerifyToken(token);
    expect(verified?.emailVerifiedAt).toBeTruthy();
    expect(verified?.emailVerifyTokenHash).toBeNull();
    expect(verified?.sessionVersion).toBe(stored.sessionVersion + 1);
    expect(await findUserByEmailVerifyToken(token)).toBeNull();
  });

  it("rejects an expired email verification token", async () => {
    const user = await createBuyer("expired");
    const token = await issueEmailVerifyToken(user.id);
    await prisma.user.update({
      where: { id: user.id },
      data: { emailVerifyTokenExpiresAt: new Date(Date.now() - 1000) },
    });
    expect(await findUserByEmailVerifyToken(token)).toBeNull();
    expect(await consumeEmailVerifyToken(token)).toBeNull();
  });

  it("replaces the previous token when verification is resent", async () => {
    const user = await createBuyer("resend");
    const first = await issueEmailVerifyToken(user.id);
    const second = await issueEmailVerifyToken(user.id);
    expect(await findUserByEmailVerifyToken(first)).toBeNull();
    expect((await findUserByEmailVerifyToken(second))?.id).toBe(user.id);
  });

  it("renders a verification email with the confirm URL", () => {
    const rendered = renderEmailVerification({
      buyerFirstName: "Avery",
      listingAddress: "",
      preferredTimes: "",
      brokerage: "Keller Williams Select Realty",
      verifyUrl: "https://gondova.ca/verify-email/abc",
    });
    expect(rendered.template).toBe("email_verification");
    expect(rendered.emailBody).toContain("https://gondova.ca/verify-email/abc");
    expect(rendered.emailBody).toMatch(/24 hours/);
  });

  it("formats a Resend request and posts it with fetch", async () => {
    vi.stubEnv("EMAIL_FROM", "Gondova <no-reply@gondova.ca>");
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    const built = buildResendRequest({
      to: "avery@example.com",
      subject: "Verify your Gondova email",
      text: "Confirm this email",
    });
    expect(built.url).toBe("https://api.resend.com/emails");
    expect(built.init.headers.Authorization).toBe("Bearer re_test_key");
    expect(JSON.parse(built.init.body)).toEqual({
      from: "Gondova <no-reply@gondova.ca>",
      to: ["avery@example.com"],
      subject: "Verify your Gondova email",
      text: "Confirm this email",
    });

    const fetchMock = vi.fn().mockResolvedValue({ ok: true, text: async () => "" });
    vi.stubGlobal("fetch", fetchMock);
    await sendResendEmail({ to: "avery@example.com", subject: "Hello", text: "Body" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://api.resend.com/emails");
  });

  it("formats Twilio SMS and Verify requests", () => {
    vi.stubEnv("TWILIO_ACCOUNT_SID", "ACxxxxxxxx");
    vi.stubEnv("TWILIO_AUTH_TOKEN", "token");
    vi.stubEnv("TWILIO_FROM_NUMBER", "+19025550100");
    vi.stubEnv("TWILIO_VERIFY_SERVICE_SID", "VAxxxxxxxx");

    const sms = buildTwilioSmsRequest({ to: "+19025550148", body: "Gondova verification code: 123456" });
    expect(sms.url).toBe("https://api.twilio.com/2010-04-01/Accounts/ACxxxxxxxx/Messages.json");
    expect(sms.init.headers.Authorization).toMatch(/^Basic /);
    expect(sms.init.body).toContain("To=%2B19025550148");
    expect(sms.init.body).toContain("From=%2B19025550100");

    const start = buildTwilioVerifyStartRequest("+19025550148");
    expect(start.url).toBe("https://verify.twilio.com/v2/Services/VAxxxxxxxx/Verifications");
    expect(start.init.body).toContain("Channel=sms");

    const check = buildTwilioVerifyCheckRequest({ to: "+19025550148", code: "123456" });
    expect(check.url).toBe("https://verify.twilio.com/v2/Services/VAxxxxxxxx/VerificationCheck");
    expect(check.init.body).toContain("Code=123456");
  });

  it("normalizes Canadian mobiles to E.164", () => {
    expect(normalizePhoneE164("902-555-0148")).toBe("+19025550148");
    expect(normalizePhoneE164("+1 902 555 0148")).toBe("+19025550148");
  });

  it("sends, verifies, expires, and locks a phone OTP", async () => {
    const user = await createBuyer("otp");
    const sent = await sendPhoneOtp({ phone: "902-555-0199", userId: user.id, email: user.email });
    expect(sent.ok).toBe(true);
    if (!sent.ok) return;
    expect(sent.demoCode).toMatch(/^\d{6}$/);

    const phone = "+19025550199";
    const stored = await prisma.phoneVerificationCode.findFirstOrThrow({
      where: { phone, consumedAt: null },
    });
    expect(stored.codeHash).toBe(hashPhoneOtp(phone, sent.demoCode ?? ""));
    expect(stored.expiresAt.getTime()).toBeGreaterThan(Date.now() + 9 * 60 * 1000);

    const bad = await verifyPhoneOtp({ phone, code: "000000", userId: user.id });
    expect(bad.ok).toBe(false);

    const good = await verifyPhoneOtp({ phone: "902-555-0199", code: sent.demoCode ?? "", userId: user.id });
    expect(good.ok).toBe(true);
    if (!good.ok) return;
    expect(verifyPhoneProof(good.proof, phone)).toBe(true);
    const updated = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(updated.phoneVerifiedAt).toBeTruthy();
    expect(updated.phone).toBe(phone);
  });

  it("rejects an expired phone OTP and locks after five bad attempts", async () => {
    const expiredPhone = "+19025550200";
    await prisma.phoneVerificationCode.create({
      data: {
        phone: expiredPhone,
        codeHash: hashPhoneOtp(expiredPhone, "123456"),
        expiresAt: new Date(Date.now() - 1000),
      },
    });
    expect((await verifyPhoneOtp({ phone: expiredPhone, code: "123456" })).ok).toBe(false);

    const lockedPhone = "+19025550201";
    await prisma.phoneVerificationCode.create({
      data: {
        phone: lockedPhone,
        codeHash: hashPhoneOtp(lockedPhone, "123456"),
        expiresAt: new Date(Date.now() + 60_000),
      },
    });
    for (let i = 0; i < 5; i += 1) {
      const attempt = await verifyPhoneOtp({ phone: lockedPhone, code: "000000" });
      expect(attempt.ok).toBe(false);
    }
    const locked = await verifyPhoneOtp({ phone: lockedPhone, code: "123456" });
    expect(locked.ok).toBe(false);
    await prisma.phoneVerificationCode.deleteMany({ where: { phone: { in: [expiredPhone, lockedPhone] } } });
  });

  it("issues a phone proof that does not match a different number", () => {
    const proof = issuePhoneProof("+19025550148");
    expect(verifyPhoneProof(proof, "+19025550148")).toBe(true);
    expect(verifyPhoneProof(proof, "+19025550149")).toBe(false);
  });

  it("passes Turnstile when unconfigured and checks siteverify when a secret is set", async () => {
    const empty = new FormData();
    expect(await verifyBotCheck(empty)).toBe(true);

    vi.stubEnv("TURNSTILE_SECRET_KEY", "turnstile-secret");
    expect(await verifyBotCheck(empty)).toBe(false);

    const form = new FormData();
    form.set("cf-turnstile-response", "ok-token");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    });
    vi.stubGlobal("fetch", fetchMock);
    expect(await verifyBotCheck(form, "203.0.113.10")).toBe(true);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    const body = String(fetchMock.mock.calls[0]?.[1]?.body ?? "");
    expect(body).toContain("secret=turnstile-secret");
    expect(body).toContain("response=ok-token");
    expect(body).toContain("remoteip=203.0.113.10");

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: false }),
    });
    expect(await verifyBotCheck(form, "203.0.113.10")).toBe(false);
  });
});
