import { expect, test } from "./fixtures";
import { attachRuntimeGuards, disableMapAreaFilter, waitForSearchResults } from "./helpers";

test.describe("public browse", () => {
  test("homepage loads featured sample homes without runtime errors", async ({ page }) => {
    const guards = attachRuntimeGuards(page);
    const response = await page.goto("/");
    expect(response?.ok()).toBeTruthy();
    await expect(page.getByRole("heading", { name: "Book the showing. We find the agent." })).toBeVisible();
    await expect(page.getByRole("link", { name: "Search the map" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Homes that are not for sale" })).toBeVisible();
    await expect(page.getByRole("link", { name: "88 Fictional Harbourview" }).first()).toBeVisible();
    await expect(page.getByText(/Est\. cashback/i).first()).toBeVisible();
    await expect(page.getByText(/Verify the actual buy-side commission and rebate amount with a licensed real estate agent/i).first()).toBeVisible();
    await guards.assertClean();
  });

  test("search, filter, and sort sample listings", async ({ page }) => {
    const guards = attachRuntimeGuards(page);
    await page.goto("/listings");
    await waitForSearchResults(page);
    await disableMapAreaFilter(page);
    await expect(page.getByText(/sample homes/i).first()).toBeVisible();

    await page.locator('input[placeholder="Address, sample ID, neighbourhood"]').locator("visible=true").fill("Harbourview");
    await expect(page.getByRole("link", { name: "88 Fictional Harbourview" })).toBeVisible();
    await expect(page.getByText(/1 sample home/i)).toBeVisible();

    await page.locator('input[placeholder="Address, sample ID, neighbourhood"]').locator("visible=true").fill("");
    await page.getByLabel("Neighbourhood").locator("visible=true").selectOption("South End");
    await expect(page.getByRole("link", { name: "88 Fictional Harbourview" })).toBeVisible();

    await page.getByLabel("Neighbourhood").locator("visible=true").selectOption("");
    await page.getByLabel("Sort").locator("visible=true").selectOption("price-asc");
    const firstPrice = page.locator("article").first().getByText(/^\$[\d,]+$/);
    await expect(firstPrice).toBeVisible();

    await page.locator('input[placeholder="Address, sample ID, neighbourhood"]').locator("visible=true").fill("zzzz-no-such-home");
    await expect(page.getByText("No sample homes match")).toBeVisible();
    await guards.assertClean();
  });

  test("listing detail opens cleanly and unknown listings return 404", async ({ page }) => {
    const guards = attachRuntimeGuards(page);
    const detail = await page.goto("/listings/south-end-harbourview");
    expect(detail?.ok()).toBeTruthy();
    await expect(page.getByRole("heading", { name: "88 Fictional Harbourview" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Request a showing" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Request a showing" })).toBeVisible();
    await guards.assertClean();

    const missing = await page.goto("/listings/does-not-exist");
    expect(missing?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "That sample home is not on the board." })).toBeVisible();
    await expect(page.getByRole("link", { name: "Browse listings" })).toHaveAttribute("href", "/listings");
  });
});
