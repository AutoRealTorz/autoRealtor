import { runDueSavedSearchAlerts } from "@/lib/alert-runner";
import { processExpiredOffers } from "@/lib/dispatch";
import { drainOutbox } from "@/lib/outbox";

export const JOB_KINDS = ["timeouts", "alerts", "outbox"] as const;
export type JobKind = (typeof JOB_KINDS)[number];

export function isJobKind(value: string): value is JobKind {
  return (JOB_KINDS as readonly string[]).includes(value);
}

export async function runBackgroundJobs(options: {
  jobs?: JobKind[];
  now?: Date;
  alertBatchSize?: number;
  outboxLimit?: number;
} = {}) {
  const jobs = options.jobs?.length ? options.jobs : [...JOB_KINDS];
  const now = options.now ?? new Date();
  const result: {
    timeouts?: Awaited<ReturnType<typeof processExpiredOffers>>;
    alerts?: Awaited<ReturnType<typeof runDueSavedSearchAlerts>>;
    outbox?: Awaited<ReturnType<typeof drainOutbox>>;
  } = {};

  if (jobs.includes("timeouts")) {
    result.timeouts = await processExpiredOffers(now);
  }
  if (jobs.includes("alerts")) {
    result.alerts = await runDueSavedSearchAlerts({ batchSize: options.alertBatchSize, now });
  }
  if (jobs.includes("outbox")) {
    result.outbox = await drainOutbox({ limit: options.outboxLimit, now });
  }
  return result;
}
