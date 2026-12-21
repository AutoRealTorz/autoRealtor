import { expect, test } from "./fixtures";
import { DEMO_ACCOUNTS, login } from "./helpers";

test.describe("CASL, unsubscribe, and API endpoints", () => {
  test("consent centre, express opt-in, and token unsubscribe work", async ({ page }) => {
    await login(page, DEMO_ACCOUNTS.buyer);
    await page.goto("/buyer/consent");
    await expect(page.getByRole("heading", { name: "Consent centre" })).toBeVisible();
    await expect(page.getByText("Implied inquiry consent")).toBeVisible();

    const unsubscribeHref = await page.getByRole("link", { name: /\/unsubscribe\// }).getAttribute("href");
    expect(unsubscribeHref).toBeTruthy();

    if (await page.getByRole("button", { name: "Record express consent" }).count()) {
      await page.getByRole("button", { name: "Record express consent" }).click();
      await expect(page.getByText("Tick the express-consent box to opt in.")).toBeVisible();
      await page.locator('input[name="expressConsent"]').check();
      await page.getByRole("button", { name: "Record express consent" }).click();
      await expect(page.getByText("Express consent recorded.")).toBeVisible();
    }

    await page.goto(unsubscribeHref!);
    await expect(page.getByRole("heading", { name: "Unsubscribe" })).toBeVisible();
    await page.getByRole("button", { name: "Unsubscribe now" }).click();
    await expect(page.getByText("You are unsubscribed from commercial messages.")).toBeVisible();

    const invalid = await page.goto("/unsubscribe/not-a-real-token");
    expect(invalid?.ok()).toBeTruthy();
    await expect(page.getByText("That unsubscribe link is not valid.")).toBeVisible();
  });

  test("health and public API endpoints return expected statuses", async ({ request }) => {
    const health = await request.get("/api/health");
    expect(health.status()).toBe(200);
    expect(await health.json()).toEqual({ ok: true, db: "up" });

    const session = await request.get("/api/session");
    expect(session.status()).toBe(200);
    expect(await session.json()).toMatchObject({ session: null });

    const favorites = await request.get("/api/favorites");
    expect(favorites.status()).toBe(200);
    expect(await favorites.json()).toMatchObject({ signedIn: false, ids: [] });

    const search = await request.get("/api/listings/search?status=ACTIVE&sort=price-asc");
    expect(search.status()).toBe(200);
    const searchBody = await search.json();
    expect(searchBody.total).toBeGreaterThan(0);
    expect(searchBody.listings[0].price).toBeLessThanOrEqual(searchBody.listings.at(-1).price);

    const pins = await request.get("/api/listings/pins?status=ACTIVE");
    expect(pins.status()).toBe(200);
    expect((await pins.json()).pins.length).toBeGreaterThan(0);

    const jobsGet = await request.get("/api/internal/jobs");
    expect(jobsGet.status()).toBe(405);

    const jobsPost = await request.post("/api/internal/jobs");
    expect(jobsPost.status()).toBe(401);

    const missingListing = await request.get("/listings/does-not-exist");
    expect(missingListing.status()).toBe(404);
  });
});
