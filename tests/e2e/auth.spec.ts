import { expect, test } from "./fixtures";
import { DEMO_ACCOUNTS, attachRuntimeGuards, login, logout, submitLogin, uniqueEmail } from "./helpers";

test.describe("auth and security guards", () => {
  test("register, verify email in demo mode, and sign in", async ({ page }) => {
    const guards = attachRuntimeGuards(page);
    const email = uniqueEmail("buyer");
    await page.goto("/register");
    await page.getByRole("textbox", { name: "Name" }).fill("Riley Demo");
    await page.getByRole("textbox", { name: "Email" }).fill(email);
    await page.getByRole("textbox", { name: "Password" }).fill("correct-horse");
    await page.locator('input[name="wwrei"]').check();
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(page.getByRole("heading", { name: "Check your email to verify your account." })).toBeVisible();
    await expect(page.getByText("Email delivery is in demo mode")).toBeVisible();
    await page.getByRole("link", { name: "Verify this account" }).click();
    await page.getByRole("button", { name: "Verify email and continue" }).click();
    await expect(page).toHaveURL(/\/buyer\?verified=1/);
    await expect(page.getByText("Your email is verified.")).toBeVisible();
    await guards.assertClean();
  });

  test("unverified accounts cannot sign in and invalid credentials stay generic", async ({ page }) => {
    const email = uniqueEmail("unverified");
    await page.goto("/register");
    await page.getByRole("textbox", { name: "Name" }).fill("Unverified Buyer");
    await page.getByRole("textbox", { name: "Email" }).fill(email);
    await page.getByRole("textbox", { name: "Password" }).fill("correct-horse");
    await page.locator('input[name="wwrei"]').check();
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByRole("heading", { name: "Check your email to verify your account." })).toBeVisible();

    await submitLogin(page, email, "correct-horse");
    await expect(page.getByText("Verify your email before signing in.")).toBeVisible();

    await submitLogin(page, "nobody@demo.gondova.ca", "wrong-password");
    await expect(page.getByText("Those credentials do not match an account.")).toBeVisible();

    await submitLogin(page, DEMO_ACCOUNTS.buyer, "wrong-password");
    await expect(page.getByText("Those credentials do not match an account.")).toBeVisible();
  });

  test("protected routes enforce authentication and role boundaries", async ({ page, request }) => {
    const buyer = await request.get("/buyer", { maxRedirects: 0 });
    expect(buyer.status()).toBe(307);
    expect(buyer.headers().location).toMatch(/\/login\?next=%2Fbuyer|\/login\?next=\/buyer/);

    const agent = await request.get("/agent", { maxRedirects: 0 });
    expect(agent.status()).toBe(307);

    const admin = await request.get("/admin", { maxRedirects: 0 });
    expect(admin.status()).toBe(307);

    await login(page, DEMO_ACCOUNTS.buyer);
    await expect(page).toHaveURL(/\/buyer/);
    await page.goto("/agent");
    await expect(page).toHaveURL(/\/buyer/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/buyer/);

    await logout(page);
    await login(page, DEMO_ACCOUNTS.agent);
    await expect(page).toHaveURL(/\/agent/);
    await page.goto("/buyer");
    await expect(page).toHaveURL(/\/agent/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/agent/);

    await logout(page);
    await login(page, DEMO_ACCOUNTS.admin);
    await expect(page).toHaveURL(/\/admin/);
    await expect(page.getByRole("heading", { name: "Every showing and service booking." })).toBeVisible();
    await page.goto("/buyer");
    await expect(page).toHaveURL(/\/admin/);
  });
});
