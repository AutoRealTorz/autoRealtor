import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { sendPhoneOtp } from "@/lib/phone-otp";
import { clientIdentity, consumeRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const payload = (await request.json().catch(() => null)) as { phone?: string } | null;
    const phone = String(payload?.phone ?? "");
    const identity = `${clientIdentity(request.headers)}:${phone.replace(/\D/g, "")}`;
    const limited = await consumeRateLimit("phoneOtpSend", identity);
    if (!limited.allowed) {
      return jsonError("Too many verification texts. Wait a few minutes and try again.", 429);
    }

    const session = await getSession();
    const user = session ? await prisma.user.findUnique({ where: { id: session.userId } }) : null;
    const result = await sendPhoneOtp({
      phone,
      userId: user?.id,
      email: user?.email,
    });
    if (!result.ok) return jsonError(result.error, 400);
    return NextResponse.json(
      { ok: true, demoCode: result.demoCode },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return jsonError("Could not send a verification code.", 500);
  }
}
