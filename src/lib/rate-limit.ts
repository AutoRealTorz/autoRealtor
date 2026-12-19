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
} as const;

export async function consumeRateLimit(
  bucket: keyof typeof RATE_LIMITS,
  identity: string,
  now: number = Date.now(),
): Promise<RateLimitResult> {
  const rule = RATE_LIMITS[bucket];
  return getRateLimitStore().hit(`${bucket}:${identity}`, rule.limit, rule.windowMs, now);
}

export function clientIdentity(headersList: Headers, fallback = "local"): string {
  const forwarded = headersList.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headersList.get("x-real-ip") || fallback;
}

/** Hidden field bots fill in. Empty is required. Ready to swap for Turnstile later. */
export function honeypotTripped(formData: FormData): boolean {
  const trap = String(formData.get("companyWebsite") ?? "").trim();
  return trap.length > 0;
}

export async function verifyBotCheck(_formData: FormData): Promise<boolean> {
  // Hook for Turnstile/CAPTCHA. The honeypot is the current bot check.
  void _formData;
  return true;
}
