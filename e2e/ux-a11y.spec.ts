import { expect, test, type Page } from "@playwright/test";

function collectPageErrors(page: Page, ignore: RegExp[] = []) {
  const errors: string[] = [];
  const push = (text: string) => {
    if (ignore.some((pattern) => pattern.test(text))) return;
    errors.push(text);
  };
  page.on("pageerror", (error) => push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") push(message.text());
  });
  return errors;
}

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return {
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
    };
  });
  expect(overflow.scrollWidth, `scrollWidth ${overflow.scrollWidth} > clientWidth ${overflow.clientWidth}`).toBeLessThanOrEqual(
    overflow.clientWidth + 1,
  );
}

test.describe("Gondova UX and accessibility", () => {
  test("skip link is visible on focus and jumps to main content", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to main content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await skip.press("Enter");
    await expect(page.locator("main#content")).toBeFocused();
    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("branded 404 page links back to listings", async ({ page }) => {
    const errors = collectPageErrors(page, [/status of 404/]);
    const response = await page.goto("/this-page-does-not-exist-gondova");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "That page is not here." })).toBeVisible();
    await expect(page.getByRole("link", { name: "Browse listings" })).toHaveAttribute("href", "/listings");
    await expect(page.locator("main")).toBeVisible();
    await expect(page.locator("footer")).toBeVisible();
    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("listing lightbox supports keyboard open, next photo, and Escape", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/listings/south-end-harbourview");
    await expect(page.getByRole("heading", { level: 1, name: "88 Fictional Harbourview" })).toBeVisible();
    await page.getByRole("button", { name: "Open Front" }).click();
    const dialog = page.getByRole("dialog", { name: "Full screen listing photos" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
    await page.keyboard.press("Tab");
    await dialog.getByRole("button", { name: "Next photo" }).click();
    await expect(dialog.locator('[aria-live="polite"]')).toHaveText(/Photo 2 of/);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("mobile 375px browse, listing, and showing form have no horizontal overflow", async ({ page }) => {
    test.setTimeout(60_000);
    const errors = collectPageErrors(page);
    await page.setViewportSize({ width: 375, height: 812 });

    await page.goto("/");
    await expectNoHorizontalOverflow(page);

    await page.goto("/listings");
    await expect(page.getByRole("heading", { level: 1, name: "Search sample homes" })).toBeAttached();
    const mapToggle = page.getByRole("button", { name: "Map", exact: true });
    const listToggle = page.getByRole("button", { name: /List ·/ });
    await expect(mapToggle).toBeVisible();
    await expect(listToggle).toBeVisible();
    const listBox = await listToggle.boundingBox();
    expect(listBox, "Map/List toggle should be on screen").toBeTruthy();
    expect(listBox!.y + listBox!.height).toBeLessThanOrEqual(812);
    expect(listBox!.height).toBeGreaterThanOrEqual(44);
    await listToggle.click();
    await expect(page.getByText(/\d+ sample homes?/)).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.goto("/listings/south-end-harbourview");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const showingButton = page.getByRole("button", { name: "Request a Showing" });
    await expect(showingButton).toBeVisible();
    const showingBox = await showingButton.boundingBox();
    expect(showingBox?.height ?? 0).toBeGreaterThanOrEqual(44);
    await showingButton.click();
    const showingDialog = page.getByRole("dialog", { name: "Request a showing" });
    await expect(showingDialog).toBeVisible();
    const dateField = showingDialog.getByLabel("Preferred date");
    await expect(dateField).toBeVisible();
    const dateBox = await dateField.boundingBox();
    expect(dateBox?.height ?? 0).toBeGreaterThanOrEqual(44);
    await expectNoHorizontalOverflow(page);

    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("public routes render landmarks without console errors", async ({ page }) => {
    const errors = collectPageErrors(page);
    for (const path of ["/", "/listings", "/cashback", "/login", "/how-it-works"]) {
      await page.goto(path);
      await expect(page.locator("main#content")).toBeVisible();
      await expect(page.getByRole("banner")).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    }
    expect(errors, errors.join("\n")).toEqual([]);
  });
});
