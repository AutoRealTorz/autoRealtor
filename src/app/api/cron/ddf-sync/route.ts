import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { authorizeDdfSync } from "@/lib/ddf/auth";
import { parseDryRun, runConfiguredDdfSync } from "@/lib/ddf/run";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!(await authorizeDdfSync(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const dryRun = parseDryRun(url.searchParams.get("dryRun"));
  const fixture = parseDryRun(url.searchParams.get("fixture")) || process.env.DDF_PROVIDER === "fixture";

  try {
    const result = await runConfiguredDdfSync({ dryRun, fixture });
    if (!result.dryRun && !result.skippedRun) {
      revalidateTag("listings", "max");
    }
    return NextResponse.json(result, {
      status: result.ok ? 200 : 500,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "DDF sync failed.";
    return NextResponse.json({ error: message }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
