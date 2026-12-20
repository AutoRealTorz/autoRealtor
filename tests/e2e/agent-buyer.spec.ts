import { expect, test } from "./fixtures";
import {
  DEMO_ACCOUNTS,
  attachRuntimeGuards,
  fillGuestShowingForm,
  login,
  logout,
  uniqueEmail,
} from "./helpers";

async function claimGuestShowing(
  page: import("@playwright/test").Page,
  input: { slug: string; heading: string; email: string; time: string },
) {
  await page.goto(`/listings/${input.slug}`);
  await fillGuestShowingForm(page, {
    firstName: "Casey",
    lastName: "Buyer",
    email: input.email,
    time: input.time,
  });
  await page.getByRole("button", { name: "Request a showing" }).click();
  await page.getByRole("link", { name: "Set a password and claim the account" }).click();
  await page.getByRole("textbox", { name: "New password" }).fill("claim-pass-1");
  await page.getByRole("button", { name: "Claim account" }).click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  await expect(page.getByText(input.heading)).toBeVisible();
}

test.describe("agent dispatch and buyer file", () => {
  test("agent accepts a showing and the buyer sees status, searches, and the transaction file", async ({ page }) => {
    const guards = attachRuntimeGuards(page);
    const email = uniqueEmail("accept");
    await claimGuestShowing(page, {
      slug: "south-end-harbourview",
      heading: "88 Fictional Harbourview",
      email,
      time: "13:00",
    });

    await logout(page);
    await login(page, DEMO_ACCOUNTS.agent);
    await expect(page.getByRole("heading", { name: /dispatch/i })).toBeVisible();
    await expect(page.getByText("88 Fictional Harbourview").first()).toBeVisible();
    await page.getByRole("link", { name: "Open showing" }).first().click();
    await page.getByRole("button", { name: "Claim showing" }).click();
    await expect(page.getByText("Claimed").first()).toBeVisible();

    await logout(page);
    await login(page, email, "claim-pass-1");
    await expect(page.getByText("Claimed").first()).toBeVisible();
    await page.getByRole("link", { name: "Open showing" }).click();
    await expect(page.getByRole("link", { name: "Open the checklist" })).toBeVisible();
    await page.getByRole("link", { name: "Open the checklist" }).click();
    await expect(page.getByRole("heading", { name: "88 Fictional Harbourview, South End" })).toBeVisible();
    await page.getByRole("button", { name: /transaction file/i }).click();
    await expect(page.getByRole("heading", { name: "Compliance snapshot" })).toBeVisible();
    await expect(page.getByText(/estimated rebate/i)).toBeVisible();

    await page.goto("/listings");
    await page.getByLabel("Neighbourhood").locator("visible=true").selectOption("South End");
    await page.getByRole("button", { name: "Save this search" }).locator("visible=true").click();
    await expect(page).toHaveURL(/\/buyer\/searches/);
    await expect(page.getByText("Search saved.")).toBeVisible();
    await guards.assertClean();
  });

  test("agent decline passes the visit to the next agent", async ({ page }) => {
    const email = uniqueEmail("decline");
    await claimGuestShowing(page, {
      slug: "south-end-harbourview",
      heading: "88 Fictional Harbourview",
      email,
      time: "15:00",
    });
    await logout(page);
    await login(page, DEMO_ACCOUNTS.agent);
    await page.getByRole("link", { name: "Open showing" }).first().click();
    await page.getByRole("button", { name: "Decline and pass it on" }).click();
    await expect(page).toHaveURL(/\/agent/);

    await logout(page);
    await login(page, DEMO_ACCOUNTS.camille);
    await expect(page.getByText("88 Fictional Harbourview").first()).toBeVisible();
    await page.getByRole("link", { name: "Open showing" }).first().click();
    await expect(page.getByText("Camille Boudreau").first()).toBeVisible();
    await expect(page.getByText("Offered to agent").or(page.getByText("Claimed")).first()).toBeVisible();
  });

  test("timeout simulation escalates an open offer", async ({ page }) => {
    const email = uniqueEmail("timeout");
    await claimGuestShowing(page, {
      slug: "schmidtville-birch-gold",
      heading: "14 Birch & Gold Lane",
      email,
      time: "11:00",
    });
    await page.getByRole("link", { name: "Open showing" }).click();
    await expect(page.getByRole("button", { name: "Simulate timeout / escalate" })).toBeVisible();
    await page.getByRole("button", { name: "Simulate timeout / escalate" }).click();
    await expect(page.getByText(/Camille Boudreau|Broker fallback|Offered|No agent/i).first()).toBeVisible();
  });

  test("seeded buyer portal shows showing status, saved searches, and cashback tracker", async ({ page }) => {
    await login(page, DEMO_ACCOUNTS.buyer);
    await expect(page.getByRole("heading", { name: "Hello, Avery." })).toBeVisible();
    await expect(page.getByRole("heading", { name: "88 Fictional Harbourview, South End" })).toBeVisible();
    await expect(page.getByText(/Latest cashback estimate/i)).toBeVisible();
    await page.getByRole("link", { name: "Saved searches" }).click();
    await expect(page.getByRole("heading", { name: "South End detached under $1.5M" })).toBeVisible();
    await page.goto("/buyer");
    await page.getByRole("link", { name: "Open checklist" }).click();
    await page.getByRole("button", { name: "Open transaction file" }).click();
    await expect(page.getByRole("heading", { name: "Compliance snapshot" })).toBeVisible();
    await expect(page.getByText(/estimated rebate/i)).toBeVisible();
  });
});
