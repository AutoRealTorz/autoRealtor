import type { FetchLike } from "./oauth";

export class DdfHttpError extends Error {
  readonly status: number;
  readonly retryable: boolean;

  constructor(message: string, status: number, retryable = false) {
    super(message);
    this.name = "DdfHttpError";
    this.status = status;
    this.retryable = retryable;
  }
}

const RETRYABLE = new Set([408, 429, 500, 502, 503, 504]);

export function retryAfterMs(response: Response, attempt: number): number {
  const header = response.headers.get("retry-after");
  if (header) {
    const seconds = Number.parseInt(header, 10);
    if (Number.isFinite(seconds) && seconds >= 0) return Math.min(seconds * 1000, 30_000);
  }
  return Math.min(250 * 2 ** attempt, 8_000);
}

export async function sleep(ms: number): Promise<void> {
  if (ms <= 0) return;
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchJsonWithRetry<T>(options: {
  url: string;
  fetchImpl?: FetchLike;
  headers?: Record<string, string> | (() => Promise<Record<string, string>> | Record<string, string>);
  retries?: number;
  onUnauthorized?: () => Promise<void>;
}): Promise<T> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const retries = options.retries ?? 3;
  let unauthorizedRetried = false;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const extraHeaders = typeof options.headers === "function" ? await options.headers() : (options.headers ?? {});
    const response = await fetchImpl(options.url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        ...extraHeaders,
      },
    });

    if (response.status === 401 && options.onUnauthorized && !unauthorizedRetried) {
      unauthorizedRetried = true;
      await options.onUnauthorized();
      attempt -= 1;
      continue;
    }

    if (response.ok) {
      return (await response.json()) as T;
    }

    if (response.status === 404) {
      throw new DdfHttpError(`DDF resource not found: ${options.url}`, 404, false);
    }

    const retryable = RETRYABLE.has(response.status);
    if (retryable && attempt < retries) {
      await sleep(retryAfterMs(response, attempt));
      continue;
    }

    throw new DdfHttpError(
      `DDF request failed with HTTP ${response.status} for ${options.url}`,
      response.status,
      retryable,
    );
  }

  throw new DdfHttpError(`DDF request exhausted retries for ${options.url}`, 503, true);
}
