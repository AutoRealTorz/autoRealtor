import { NextResponse } from "next/server";
import { authorizeCronSecret } from "@/lib/cron-auth";
import { drainOutbox } from "@/lib/outbox";

export const dynamic = "force-dynamic";

function parseLimit(value: string | null): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 25;
  return Math.min(100, Math.max(1, Math.floor(parsed)));
}

async function drain(request: Request) {
  if (!authorizeCronSecret(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const limit = parseLimit(url.searchParams.get("limit"));

  try {
    const result = await drainOutbox({ limit });
    const done = result.filter((item) => item.status === "DONE").length;
    const retry = result.filter((item) => item.status === "RETRY").length;
    const failed = result.filter((item) => item.status === "FAILED").length;
    return NextResponse.json(
      { ok: true, processed: result.length, done, retry, failed, result },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "Outbox drain failed." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}

export async function GET(request: Request) {
  return drain(request);
}

export async function POST(request: Request) {
  return drain(request);
}
