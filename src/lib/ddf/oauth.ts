import { DDF_SCOPE, DDF_TOKEN_SKEW_MS } from "./types";

export type DdfTokenResponse = {
  access_token: string;
  expires_in: number;
  token_type?: string;
  scope?: string;
};

export type DdfTokenCacheEntry = {
  accessToken: string;
  expiresAt: number;
};

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export class DdfAuthError extends Error {
  readonly status: number;

  constructor(message: string, status = 401) {
    super(message);
    this.name = "DdfAuthError";
    this.status = status;
  }
}

export class DdfTokenClient {
  private cache: DdfTokenCacheEntry | null = null;
  private inflight: Promise<string> | null = null;

  constructor(
    private readonly options: {
      tokenUrl: string;
      clientId: string;
      clientSecret: string;
      fetchImpl?: FetchLike;
      now?: () => number;
      scope?: string;
    },
  ) {}

  peek(): DdfTokenCacheEntry | null {
    return this.cache;
  }

  clear(): void {
    this.cache = null;
  }

  async getAccessToken(forceRefresh = false): Promise<string> {
    const now = this.options.now?.() ?? Date.now();
    if (!forceRefresh && this.cache && this.cache.expiresAt - DDF_TOKEN_SKEW_MS > now) {
      return this.cache.accessToken;
    }
    if (this.inflight) return this.inflight;
    this.inflight = this.requestToken().finally(() => {
      this.inflight = null;
    });
    return this.inflight;
  }

  private async requestToken(): Promise<string> {
    const fetchImpl = this.options.fetchImpl ?? fetch;
    const body = new URLSearchParams({
      grant_type: "client_credentials",
      client_id: this.options.clientId,
      client_secret: this.options.clientSecret,
      scope: this.options.scope ?? DDF_SCOPE,
    });

    const response = await fetchImpl(this.options.tokenUrl, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    });

    if (!response.ok) {
      throw new DdfAuthError(`CREA DDF token request failed with HTTP ${response.status}.`, response.status);
    }

    const payload = (await response.json()) as Partial<DdfTokenResponse>;
    if (!payload.access_token || typeof payload.access_token !== "string") {
      throw new DdfAuthError("CREA DDF token response did not include an access_token.");
    }

    const expiresIn = typeof payload.expires_in === "number" && payload.expires_in > 0 ? payload.expires_in : 3600;
    const now = this.options.now?.() ?? Date.now();
    this.cache = {
      accessToken: payload.access_token,
      expiresAt: now + expiresIn * 1000,
    };
    return payload.access_token;
  }
}
