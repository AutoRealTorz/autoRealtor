import { describe, expect, it, vi } from "vitest";
import { DdfTokenClient, type FetchLike } from "./oauth";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("DDF OAuth token client", () => {
  it("requests a client-credentials token and caches it until near expiry", async () => {
    let now = 1_000_000;
    const fetchImpl = vi.fn<FetchLike>(async () =>
      jsonResponse({ access_token: "token-1", expires_in: 3600, token_type: "Bearer", scope: "DDFApi_Read" }),
    );
    const client = new DdfTokenClient({
      tokenUrl: "https://identity.example.test/connect/token",
      clientId: "client",
      clientSecret: "secret",
      fetchImpl,
      now: () => now,
    });

    await expect(client.getAccessToken()).resolves.toBe("token-1");
    await expect(client.getAccessToken()).resolves.toBe("token-1");
    expect(fetchImpl).toHaveBeenCalledTimes(1);

    const firstCall = fetchImpl.mock.calls[0];
    expect(firstCall?.[1]?.method).toBe("POST");
    expect(String(firstCall?.[1]?.body)).toContain("grant_type=client_credentials");
    expect(String(firstCall?.[1]?.body)).toContain("scope=DDFApi_Read");

    now += 3_600_000;
    fetchImpl.mockResolvedValueOnce(
      jsonResponse({ access_token: "token-2", expires_in: 3600, token_type: "Bearer" }),
    );
    await expect(client.getAccessToken()).resolves.toBe("token-2");
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("force-refreshes after a 401-style cache clear", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ access_token: "token-a", expires_in: 3600 }))
      .mockResolvedValueOnce(jsonResponse({ access_token: "token-b", expires_in: 3600 }));
    const client = new DdfTokenClient({
      tokenUrl: "https://identity.example.test/connect/token",
      clientId: "client",
      clientSecret: "secret",
      fetchImpl,
    });

    await expect(client.getAccessToken()).resolves.toBe("token-a");
    client.clear();
    await expect(client.getAccessToken(true)).resolves.toBe("token-b");
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("fails when CREA returns no access token", async () => {
    const client = new DdfTokenClient({
      tokenUrl: "https://identity.example.test/connect/token",
      clientId: "client",
      clientSecret: "secret",
      fetchImpl: async () => jsonResponse({ error: "invalid_client" }, 400),
    });
    await expect(client.getAccessToken()).rejects.toThrow(/token request failed/i);
  });
});
