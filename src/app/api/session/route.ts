import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { phoneVerificationStatus } from "@/lib/phone-otp";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getSession();
    const user = session ? await prisma.user.findUnique({ where: { id: session.userId } }) : null;
    return NextResponse.json(
      {
        session: session
          ? {
              name: session.name,
              role: session.role,
              userId: session.userId,
              phone: user?.phone ?? null,
              phoneVerified: Boolean(user?.phoneVerifiedAt && user.phone),
            }
          : null,
        phoneVerification: phoneVerificationStatus(),
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return jsonError("Session lookup failed.", 500);
  }
}
