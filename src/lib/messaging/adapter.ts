import { prisma } from "@/lib/db";
import type { RenderedMessage } from "./templates";

export type OutboundNotice = {
  userId: string;
  showingId?: string;
  email: string;
  phone?: string | null;
  rendered: RenderedMessage;
};

export interface MessagingAdapter {
  id: string;
  sendTransactional(notice: OutboundNotice): Promise<void>;
}

/**
 * Demo adapter: records email, SMS, and in-app copies in the message log.
 * No live provider keys are required. Swap this for a real email/SMS client later.
 */
export class DemoMessagingAdapter implements MessagingAdapter {
  id = "demo-log";

  async sendTransactional(notice: OutboundNotice): Promise<void> {
    const channels: { channel: string; subject: string; body: string }[] = [
      { channel: "IN_APP", subject: notice.rendered.subject, body: notice.rendered.emailBody },
      { channel: "EMAIL", subject: notice.rendered.subject, body: notice.rendered.emailBody },
    ];
    if (notice.phone) {
      channels.push({ channel: "SMS", subject: notice.rendered.subject, body: notice.rendered.smsBody });
    }

    await prisma.message.createMany({
      data: channels.map((item) => ({
        userId: notice.userId,
        showingId: notice.showingId,
        channel: item.channel,
        direction: "OUTBOUND",
        template: notice.rendered.template,
        subject: item.subject,
        body: item.body,
        status: "DELIVERED",
      })),
    });
  }
}

export function getMessagingAdapter(): MessagingAdapter {
  return new DemoMessagingAdapter();
}
