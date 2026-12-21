export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
};

export interface RateLimitStore {
  hit(key: string, limit: number, windowMs: number, now?: number): Promise<RateLimitResult>;
}

type WindowEntry = { timestamps: number[] };

/** In-memory sliding window for local/dev. Swap `setRateLimitStore` for Redis in production. */
export class MemoryRateLimitStore implements RateLimitStore {
  private readonly windows = new Map<string, WindowEntry>();

  async hit(key: string, limit: number, windowMs: number, now: number = Date.now()): Promise<RateLimitResult> {
    const cutoff = now - windowMs;
    const current = this.windows.get(key) ?? { timestamps: [] };
    current.timestamps = current.timestamps.filter((stamp) => stamp > cutoff);
    if (current.timestamps.length >= limit) {
      const oldest = current.timestamps[0] ?? now;
      this.windows.set(key, current);
      return { allowed: false, remaining: 0, retryAfterMs: Math.max(0, oldest + windowMs - now) };
    }
    current.timestamps.push(now);
    this.windows.set(key, current);
    return { allowed: true, remaining: Math.max(0, limit - current.timestamps.length), retryAfterMs: 0 };
  }

  reset() {
    this.windows.clear();
  }
}

const memoryStore = new MemoryRateLimitStore();
let activeStore: RateLimitStore = memoryStore;

export function setRateLimitStore(store: RateLimitStore) {
  activeStore = store;
}

export function getRateLimitStore(): RateLimitStore {
  return activeStore;
}

export function resetRateLimitStore() {
  memoryStore.reset();
  activeStore = memoryStore;
}

export const RATE_LIMITS = {
  login: { limit: 8, windowMs: 15 * 60_000 },
  register: { limit: 5, windowMs: 15 * 60_000 },
  bookShowing: { limit: 6, windowMs: 15 * 60_000 },
  alertRun: { limit: 8, windowMs: 15 * 60_000 },
  passwordReset: { limit: 5, windowMs: 15 * 60_000 },
  emailVerifyResend: { limit: 5, windowMs: 15 * 60_000 },
  phoneOtpSend: { limit: 5, windowMs: 15 * 60_000 },
  phoneOtpCheck: { limit: 10, windowMs: 15 * 60_000 },
  claimAccount: { limit: 8, windowMs: 15 * 60_000 },
  consentChange: { limit: 10, windowMs: 15 * 60_000 },
} as const;

export async function consumeRateLimit(
  bucket: keyof typeof RATE_LIMITS,
  identity: string,
  now: number = Date.now(),
): Promise<RateLimitResult> {
  const rule = RATE_LIMITS[bucket];
  return getRateLimitStore().hit(`${bucket}:${identity}`, rule.limit, rule.windowMs, now);
}

const IPV4 = /^(?:\d{1,3}\.){3}\d{1,3}$/;
const IPV6 = /^[0-9a-f:]+$/i;

export function normalizeClientIp(value: string | null | undefined): string | null {
  const raw = (value ?? "").trim().replace(/^\[|\]$/g, "");
  if (!raw || raw.length > 64) return null;
  if (IPV4.test(raw)) {
    const octets = raw.split(".").map((part) => Number(part));
    if (octets.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return null;
    return raw;
  }
  if (raw.includes(":") && IPV6.test(raw)) return raw.toLowerCase();
  return null;
}

export function clientIdentity(headersList: Headers, fallback = "unknown"): string {
  const forwarded = normalizeClientIp(headersList.get("x-forwarded-for")?.split(",")[0]);
  if (forwarded) return forwarded;
  return normalizeClientIp(headersList.get("x-real-ip")) || fallback;
}

/** Hidden field bots fill in. Empty is required. */
export function honeypotTripped(formData: FormData): boolean {
  const trap = String(formData.get("companyWebsite") ?? "").trim();
  return trap.length > 0;
}

const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

async function requestClientIp(): Promise<string | undefined> {
  try {
    const { headers } = await import("next/headers");
    return clientIdentity(await headers());
  } catch {
    return undefined;
  }
}

export async function verifyBotCheck(formData: FormData, remoteIp?: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) return true;

  const token = String(formData.get("cf-turnstile-response") ?? "").trim();
  if (!token) return false;

  const body = new URLSearchParams({ secret, response: token });
  const ip = remoteIp ?? (await requestClientIp());
  if (ip && ip !== "local") body.set("remoteip", ip);

  try {
    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
    if (!response.ok) return false;
    const payload = (await response.json().catch(() => null)) as { success?: boolean } | null;
    return payload?.success === true;
  } catch {
    return false;
  }
}
