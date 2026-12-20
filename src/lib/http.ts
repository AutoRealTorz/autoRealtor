import { NextResponse } from "next/server";

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

export function publicJson<T>(body: T, cacheControl = "public, s-maxage=30, stale-while-revalidate=120") {
  return NextResponse.json(body, { headers: { "Cache-Control": cacheControl } });
}
