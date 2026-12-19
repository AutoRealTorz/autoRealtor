import { NextResponse } from "next/server";
import { favoriteIdsForSession } from "@/app/actions/favorites";
import { getSession } from "@/lib/auth";
import { ROLES } from "@/lib/domain";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== ROLES.BUYER) {
    return NextResponse.json({ signedIn: false, ids: [] }, { headers: { "Cache-Control": "private, no-store" } });
  }
  const ids = await favoriteIdsForSession();
  return NextResponse.json(
    { signedIn: true, ids },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
