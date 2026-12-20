export function twilioAccountSid(): string {
  return process.env.TWILIO_ACCOUNT_SID?.trim() ?? "";
}

export function twilioAuthToken(): string {
  return process.env.TWILIO_AUTH_TOKEN?.trim() ?? "";
}

export function twilioFromNumber(): string {
  return process.env.TWILIO_FROM_NUMBER?.trim() ?? "";
}

export function twilioVerifyServiceSid(): string {
  return process.env.TWILIO_VERIFY_SERVICE_SID?.trim() ?? "";
}

export function isTwilioConfigured(): boolean {
  if (!twilioAccountSid() || !twilioAuthToken()) return false;
  return Boolean(twilioVerifyServiceSid() || twilioFromNumber());
}

export function isTwilioVerifyConfigured(): boolean {
  return Boolean(twilioAccountSid() && twilioAuthToken() && twilioVerifyServiceSid());
}

export function isPhoneVerificationRequired(): boolean {
  if (process.env.REQUIRE_PHONE_VERIFICATION === "true") return true;
  if (process.env.REQUIRE_PHONE_VERIFICATION === "false") return false;
  return Boolean(twilioAccountSid());
}

function basicAuthHeader(): string {
  return `Basic ${Buffer.from(`${twilioAccountSid()}:${twilioAuthToken()}`).toString("base64")}`;
}

export function twilioMessagesUrl(accountSid = twilioAccountSid()): string {
  return `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
}

export function twilioVerifyStartUrl(serviceSid = twilioVerifyServiceSid()): string {
  return `https://verify.twilio.com/v2/Services/${serviceSid}/Verifications`;
}

export function twilioVerifyCheckUrl(serviceSid = twilioVerifyServiceSid()): string {
  return `https://verify.twilio.com/v2/Services/${serviceSid}/VerificationCheck`;
}

export function buildTwilioSmsRequest(input: { to: string; body: string }) {
  const body = new URLSearchParams({
    To: input.to,
    From: twilioFromNumber(),
    Body: input.body,
  });
  return {
    url: twilioMessagesUrl(),
    init: {
      method: "POST" as const,
      headers: {
        Authorization: basicAuthHeader(),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    },
  };
}

export function buildTwilioVerifyStartRequest(to: string) {
  const body = new URLSearchParams({ To: to, Channel: "sms" });
  return {
    url: twilioVerifyStartUrl(),
    init: {
      method: "POST" as const,
      headers: {
        Authorization: basicAuthHeader(),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    },
  };
}

export function buildTwilioVerifyCheckRequest(input: { to: string; code: string }) {
  const body = new URLSearchParams({ To: input.to, Code: input.code });
  return {
    url: twilioVerifyCheckUrl(),
    init: {
      method: "POST" as const,
      headers: {
        Authorization: basicAuthHeader(),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    },
  };
}

async function postTwilio(request: { url: string; init: { method: "POST"; headers: Record<string, string>; body: string } }) {
  const response = await fetch(request.url, request.init);
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Twilio rejected the request (${response.status})${detail ? `: ${detail.slice(0, 180)}` : ""}`);
  }
  return response;
}

export async function sendTwilioSms(input: { to: string; body: string }): Promise<void> {
  await postTwilio(buildTwilioSmsRequest(input));
}

export async function startTwilioVerify(to: string): Promise<void> {
  await postTwilio(buildTwilioVerifyStartRequest(to));
}

export async function checkTwilioVerify(input: { to: string; code: string }): Promise<boolean> {
  const request = buildTwilioVerifyCheckRequest(input);
  const response = await fetch(request.url, request.init);
  if (!response.ok) return false;
  const payload = (await response.json().catch(() => null)) as { status?: string } | null;
  return payload?.status === "approved";
}
