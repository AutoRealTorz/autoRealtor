export const DEFAULT_EMAIL_FROM = "Gondova <no-reply@gondova.ca>";
export const RESEND_EMAILS_URL = "https://api.resend.com/emails";

export function emailFromAddress(): string {
  return process.env.EMAIL_FROM?.trim() || DEFAULT_EMAIL_FROM;
}

export function isResendConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

export type ResendEmailInput = {
  to: string;
  subject: string;
  text: string;
};

export function buildResendRequest(input: ResendEmailInput, apiKey = process.env.RESEND_API_KEY ?? "") {
  return {
    url: RESEND_EMAILS_URL,
    init: {
      method: "POST" as const,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: emailFromAddress(),
        to: [input.to],
        subject: input.subject,
        text: input.text,
      }),
    },
  };
}

export async function sendResendEmail(input: ResendEmailInput): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("RESEND_API_KEY is not set.");
  }
  const request = buildResendRequest(input, apiKey);
  const response = await fetch(request.url, request.init);
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Resend rejected the email (${response.status})${detail ? `: ${detail.slice(0, 180)}` : ""}`);
  }
}
