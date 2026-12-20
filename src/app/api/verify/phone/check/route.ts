import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { verifyPhoneOtp } from "@/lib/phone-otp";
import { clientIdentity, consumeRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const payload = (await request.json().catch(() => null)) as { phone?: string; code?: string } | null;
    const phone = String(payload?.phone ?? "");
    const code = String(payload?.code ?? "");
    const identity = `${clientIdentity(request.headers)}:${phone.replace(/\D/g, "")}`;
    const limited = await consumeRateLimit("phoneOtpCheck", identity);
    if (!limited.allowed) {
      return jsonError("Too many verification attempts. Wait a few minutes and try again.", 429);
    }

    const session = await getSession();
    const result = await verifyPhoneOtp({
      phone,
      code,
      userId: session?.userId,
    });
    if (!result.ok) return jsonError(result.error, 400);
    return NextResponse.json(
      { ok: true, proof: result.proof, phone: result.phone },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return jsonError("Could not check that verification code.", 500);
  }
}
