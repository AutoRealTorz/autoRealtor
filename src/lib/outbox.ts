import { prisma } from "@/lib/db";
import { getMessagingAdapter, type OutboundNotice } from "@/lib/messaging/adapter";

export const OUTBOX_KIND = {
  MESSAGE_TRANSACTIONAL: "MESSAGE_TRANSACTIONAL",
  MESSAGE_COMMERCIAL: "MESSAGE_COMMERCIAL",
} as const;

export type OutboxKind = (typeof OUTBOX_KIND)[keyof typeof OUTBOX_KIND];

export type OutboxPayload = {
  notice: SerializedNotice;
};

type SerializedNotice = Omit<OutboundNotice, "now"> & { now?: string };

const BACKOFF_CAP_MS = 15 * 60 * 1000;

export function outboxBackoffMs(attempts: number): number {
  return Math.min(BACKOFF_CAP_MS, 1000 * 2 ** Math.max(0, attempts));
}

export function shouldAutoDrainOutbox(): boolean {
  if (process.env.OUTBOX_AUTO_DRAIN === "true") return true;
  if (process.env.OUTBOX_AUTO_DRAIN === "false") return false;
  return process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_DEMO_MODE === "true";
}

export async function enqueueOutbox(kind: OutboxKind, notice: OutboundNotice) {
  const payload: OutboxPayload = {
    notice: {
      ...notice,
      now: notice.now?.toISOString(),
    },
  };
  const job = await prisma.outboxJob.create({
    data: {
      kind,
      payloadJson: JSON.stringify(payload),
      status: "PENDING",
    },
  });
  if (shouldAutoDrainOutbox()) {
    await drainOutbox({ limit: 25 });
  }
  return job;
}

export async function enqueueTransactional(notice: OutboundNotice) {
  return enqueueOutbox(OUTBOX_KIND.MESSAGE_TRANSACTIONAL, notice);
}

export async function enqueueCommercial(notice: OutboundNotice) {
  return enqueueOutbox(OUTBOX_KIND.MESSAGE_COMMERCIAL, notice);
}

export async function drainOutbox(options: { limit?: number; now?: Date } = {}) {
  const now = options.now ?? new Date();
  const limit = Math.min(100, Math.max(1, options.limit ?? 25));
  const pending = await prisma.outboxJob.findMany({
    where: {
      status: { in: ["PENDING", "RETRY"] },
      availableAt: { lte: now },
    },
    orderBy: { availableAt: "asc" },
    take: limit,
  });

  const results: { id: string; status: string }[] = [];
  for (const job of pending) {
    const claimed = await prisma.outboxJob.updateMany({
      where: { id: job.id, status: { in: ["PENDING", "RETRY"] } },
      data: { status: "PROCESSING", attempts: { increment: 1 } },
    });
    if (claimed.count === 0) continue;
    try {
      await processOutboxJob(job.kind, job.payloadJson);
      await prisma.outboxJob.update({
        where: { id: job.id },
        data: { status: "DONE", processedAt: new Date(), lastError: null },
      });
      results.push({ id: job.id, status: "DONE" });
    } catch (error) {
      const attempts = job.attempts + 1;
      const failed = attempts >= job.maxAttempts;
      await prisma.outboxJob.update({
        where: { id: job.id },
        data: {
          status: failed ? "FAILED" : "RETRY",
          lastError: error instanceof Error ? error.message.slice(0, 500) : "Outbox job failed",
          availableAt: new Date(now.getTime() + outboxBackoffMs(attempts)),
        },
      });
      results.push({ id: job.id, status: failed ? "FAILED" : "RETRY" });
    }
  }
  return results;
}

async function processOutboxJob(kind: string, payloadJson: string) {
  const payload = JSON.parse(payloadJson) as OutboxPayload;
  const notice: OutboundNotice = {
    ...payload.notice,
    now: payload.notice.now ? new Date(payload.notice.now) : undefined,
  };
  const adapter = getMessagingAdapter();
  if (kind === OUTBOX_KIND.MESSAGE_COMMERCIAL) {
    await adapter.sendCommercial(notice);
    return;
  }
  await adapter.sendTransactional(notice);
}
