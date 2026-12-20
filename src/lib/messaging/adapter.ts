import { commercialSendDecision, type ConsentSnapshot } from "@/lib/casl";
import { prisma } from "@/lib/db";
import { isResendConfigured, sendResendEmail } from "./resend";
import type { RenderedMessage } from "./templates";

export type OutboundNotice = {
  userId: string;
  showingId?: string;
  email: string;
  phone?: string | null;
  rendered: RenderedMessage;
  consents?: ConsentSnapshot[];
  now?: Date;
};

export interface MessagingAdapter {
  id: string;
  sendTransactional(notice: OutboundNotice): Promise<void>;
  sendCommercial(notice: OutboundNotice): Promise<{ sent: boolean; reason?: string }>;
}

async function persist(notice: OutboundNotice, status: string, bodySuffix = "") {
  const channels: { channel: string; subject: string; body: string }[] = [
    { channel: "IN_APP", subject: notice.rendered.subject, body: notice.rendered.emailBody + bodySuffix },
    { channel: "EMAIL", subject: notice.rendered.subject, body: notice.rendered.emailBody + bodySuffix },
  ];
  if (notice.phone) {
    channels.push({ channel: "SMS", subject: notice.rendered.subject, body: notice.rendered.smsBody + bodySuffix });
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
      status,
    })),
  });
}

/**
 * Demo adapter: records email, SMS, and in-app copies in the message log.
 * No live provider keys are required. Swap this for a real email/SMS client later.
 */
export class DemoMessagingAdapter implements MessagingAdapter {
  id = "demo-log";

  async sendTransactional(notice: OutboundNotice): Promise<void> {
    await persist(notice, "DELIVERED");
  }

  async sendCommercial(notice: OutboundNotice): Promise<{ sent: boolean; reason?: string }> {
    const consents = notice.consents ?? [];
    const now = notice.now ?? new Date();
    const emailDecision = commercialSendDecision({ consents, now, channel: "EMAIL" });
    if (!emailDecision.allowed) {
      await persist(notice, "BLOCKED", `\n\nNot sent: ${emailDecision.reason}`);
      return { sent: false, reason: emailDecision.reason };
    }

    const smsDecision = commercialSendDecision({ consents, now, channel: "SMS" });
    const channels: { channel: string; subject: string; body: string; status: string }[] = [
      { channel: "IN_APP", subject: notice.rendered.subject, body: notice.rendered.emailBody, status: "DELIVERED" },
      { channel: "EMAIL", subject: notice.rendered.subject, body: notice.rendered.emailBody, status: "DELIVERED" },
    ];
    if (notice.phone) {
      channels.push({
        channel: "SMS",
        subject: notice.rendered.subject,
        body: smsDecision.allowed
          ? notice.rendered.smsBody
          : `${notice.rendered.smsBody}\n\nSMS held: ${smsDecision.reason}`,
        status: smsDecision.allowed ? "DELIVERED" : "HELD_QUIET_HOURS",
      });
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
        status: item.status,
      })),
    });

    return { sent: true, reason: smsDecision.allowed ? undefined : smsDecision.reason };
  }
}

/**
 * Live email adapter. Messages are still recorded in the demo log, then sent
 * through Resend. SMS stays on the message log unless a Twilio OTP send runs separately.
 */
export class ResendMessagingAdapter extends DemoMessagingAdapter {
  id = "resend";

  async sendTransactional(notice: OutboundNotice): Promise<void> {
    await super.sendTransactional(notice);
    await sendResendEmail({
      to: notice.email,
      subject: notice.rendered.subject,
      text: notice.rendered.emailBody,
    });
  }

  async sendCommercial(notice: OutboundNotice): Promise<{ sent: boolean; reason?: string }> {
    const result = await super.sendCommercial(notice);
    if (result.sent) {
      await sendResendEmail({
        to: notice.email,
        subject: notice.rendered.subject,
        text: notice.rendered.emailBody,
      });
    }
    return result;
  }
}

export function getMessagingAdapter(): MessagingAdapter {
  return isResendConfigured() ? new ResendMessagingAdapter() : new DemoMessagingAdapter();
}
