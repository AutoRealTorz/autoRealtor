import { describe, expect, it, vi } from "vitest";
import { LiveDdfClient } from "./client";
import { FixtureDdfProvider, loadDdfFixture } from "./fixture-provider";
import { DdfTokenClient } from "./oauth";
import type { DdfRuntimeConfig } from "./config";

const config: DdfRuntimeConfig = {
  enabled: true,
  clientId: "client",
  clientSecret: "secret",
  apiUrl: "https://ddfapi.example.test/odata/v1",
  tokenUrl: "https://identity.example.test/connect/token",
  destinationId: null,
  province: "NS",
  pageSize: 100,
  fixturePath: null,
};

describe("DDF pagination", () => {
  it("follows fixture nextLink pages", async () => {
    const provider = new FixtureDdfProvider(loadDdfFixture());
    const pages = [];
    for await (const page of provider.listMasterKeys({ pageSize: 2 })) {
      pages.push(page);
    }
    expect(pages.length).toBeGreaterThan(1);
    expect(pages[0]?.nextLink).toMatch(/fixture:\/\//);
    expect(pages.at(-1)?.nextLink).toBeNull();
    expect(pages.flatMap((page) => page.value).map((row) => row.ListingKey)).toContain("NS-FIX-1001");
  });

  it("follows live @odata.nextLink pages and refreshes the token after 401", async () => {
    const fetchImpl = vi.fn(async (input: string, init?: RequestInit) => {
      if (String(input).includes("/connect/token")) {
        return new Response(JSON.stringify({ access_token: "live-token", expires_in: 3600 }), { status: 200 });
      }
      const auth = String((init?.headers as Record<string, string> | undefined)?.Authorization ?? "");
      if (auth !== "Bearer live-token") {
        return new Response("nope", { status: 401 });
      }
      if (String(input).includes("PropertyReplication") && !String(input).includes("page=2")) {
        return new Response(
          JSON.stringify({
            value: [{ ListingKey: "A", ModificationTimestamp: "2026-12-18T00:00:00.000Z" }],
            "@odata.nextLink": "https://ddfapi.example.test/odata/v1/Property/PropertyReplication()?page=2",
          }),
          { status: 200 },
        );
      }
      if (String(input).includes("page=2")) {
        return new Response(
          JSON.stringify({
            value: [{ ListingKey: "B", ModificationTimestamp: "2026-12-19T00:00:00.000Z" }],
          }),
          { status: 200 },
        );
      }
      return new Response("missing", { status: 404 });
    });

    const tokens = new DdfTokenClient({
      tokenUrl: config.tokenUrl,
      clientId: "client",
      clientSecret: "secret",
      fetchImpl,
    });
    const client = new LiveDdfClient({ config, fetchImpl, tokenClient: tokens });
    const keys: string[] = [];
    for await (const page of client.listMasterKeys()) {
      keys.push(...page.value.map((row) => row.ListingKey ?? ""));
    }
    expect(keys).toEqual(["A", "B"]);
  });
});
