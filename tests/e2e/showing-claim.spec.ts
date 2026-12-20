import { expect, test } from "./fixtures";
import { attachRuntimeGuards, fillGuestShowingForm, uniqueEmail } from "./helpers";

test.describe("showing request and account claim", () => {
  test("unauthenticated buyer can request a showing and claim the account in demo mode", async ({ page }) => {
    const guards = attachRuntimeGuards(page);
    const email = uniqueEmail("guest");

    await page.goto("/listings/hydrostone-sample-row");
    await expect(page.getByRole("heading", { name: "5 Sample Hydrostone Row" })).toBeVisible();
    await fillGuestShowingForm(page, {
      firstName: "Jamie",
      lastName: "Guest",
      email,
      time: "11:00",
    });
    await page.getByRole("button", { name: "Request a showing" }).click();

    await expect(page).toHaveURL(/\/claim\/sent/);
    await expect(page.getByRole("heading", { name: "Check your email to claim the buyer account." })).toBeVisible();
    await page.getByRole("link", { name: "Set a password and claim the account" }).click();
    await page.getByRole("textbox", { name: "New password" }).fill("claim-pass-1");
    await page.getByRole("button", { name: "Claim account" }).click();

    await expect(page).toHaveURL(/\/buyer\?claimed=1/);
    await expect(page.getByRole("heading", { name: "Hello, Jamie." })).toBeVisible();
    await expect(page.getByText("5 Sample Hydrostone Row")).toBeVisible();
    await guards.assertClean();
  });

  test("guest showing request without the WWREI acknowledgement stays on the listing", async ({ page }) => {
    await page.goto("/listings/hydrostone-sample-row");
    await page.locator('input[name="date1"]').fill("2027-01-05");
    await page.getByRole("textbox", { name: "First name" }).fill("Jamie");
    await page.getByRole("textbox", { name: "Last name" }).fill("Guest");
    await page.getByRole("textbox", { name: "Email" }).fill(uniqueEmail("nowwrei"));
    await page.getByRole("textbox", { name: "Mobile" }).fill("902-555-0188");
    await page.getByRole("button", { name: "Request a showing" }).click();
    await expect(page).toHaveURL(/\/listings\/hydrostone-sample-row/);
  });
});
