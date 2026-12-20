import { NextResponse } from "next/server";
import { isJobKind, runBackgroundJobs, type JobKind } from "@/lib/jobs";
import { authorizeWorker } from "@/lib/worker-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ error: "Use POST to run background jobs." }, { status: 405 });
}

export async function POST(request: Request) {
  if (!(await authorizeWorker(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let jobs: JobKind[] | undefined;
  let alertBatchSize: number | undefined;
  let outboxLimit: number | undefined;
  try {
    const body = (await request.json()) as {
      jobs?: string[];
      alertBatchSize?: number;
      outboxLimit?: number;
    };
    if (Array.isArray(body.jobs)) {
      jobs = body.jobs.filter(isJobKind);
    }
    alertBatchSize = body.alertBatchSize;
    outboxLimit = body.outboxLimit;
  } catch {
    jobs = undefined;
  }

  try {
    const result = await runBackgroundJobs({ jobs, alertBatchSize, outboxLimit });
    return NextResponse.json({ ok: true, result });
  } catch {
    return NextResponse.json({ error: "Background jobs failed." }, { status: 500 });
  }
}
