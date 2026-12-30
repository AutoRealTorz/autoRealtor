import { expect, test } from "./fixtures";
import { DEMO_ACCOUNTS, attachRuntimeGuards, login, logout } from "./helpers";
import type { Page } from "@playwright/test";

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
    const guards = attachRuntimeGuards(page);
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to main content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await skip.press("Enter");
    await expect(page.locator("main#content")).toBeFocused();
    await guards.assertClean();
  });

  test("branded 404 page links back to listings", async ({ page }) => {
    const guards = attachRuntimeGuards(page);
    const response = await page.goto("/this-page-does-not-exist-gondova");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "That page is not here." })).toBeVisible();
    await expect(page.getByRole("link", { name: "Browse listings" })).toHaveAttribute("href", "/listings");
    await expect(page.locator("main")).toBeVisible();
    await expect(page.locator("footer")).toBeVisible();
    await guards.assertClean();
  });

  test("listing lightbox supports keyboard open, next photo, and Escape", async ({ page }) => {
    const guards = attachRuntimeGuards(page);
    await page.goto("/listings/south-end-harbourview");
    await expect(page.getByRole("heading", { level: 1, name: "88 Fictional Harbourview" })).toBeVisible();
    await page.getByLabel("Listing gallery").getByRole("button", { name: "Open Front" }).click();
    const dialog = page.getByRole("dialog", { name: "Listing photo gallery" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(dialog.locator('[aria-live="polite"]')).toHaveText(/2 \//);
    await dialog.getByRole("button", { name: "Next photo" }).click();
    await expect(dialog.locator('[aria-live="polite"]')).toHaveText(/3 \//);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await guards.assertClean();
  });

  test("mobile 375px browse, listing, and showing form have no horizontal overflow", async ({ page }) => {
    test.setTimeout(60_000);
    const guards = attachRuntimeGuards(page);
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

    await guards.assertClean();
  });

  test("phone listings list scroll hides the header and restores the same position", async ({ page }) => {
    const guards = attachRuntimeGuards(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/listings");
    await page.getByRole("button", { name: /List ·/ }).click();
    await expect(page.locator("#listing-results").getByText(/\d+ sample homes?/)).toBeVisible();
    await expect(page.locator("[data-site-header]")).toBeVisible();
    await expect(page.locator("[data-sample-banner]")).toBeVisible();

    await page.evaluate(() => window.scrollTo(0, 900));
    const scrolled = await page.evaluate(() => {
      const header = document.querySelector("[data-site-header]");
      const notice = document.querySelector("[data-sample-banner]");
      const filters = document.querySelector(".search-shell .sticky");
      const toggle = document.querySelector(".search-pane-toggle");
      const bottom = [...document.querySelectorAll('nav[aria-label="Primary"]')].find(
        (node) => getComputedStyle(node).position === "fixed",
      );
      return {
        headerBottom: header?.getBoundingClientRect().bottom ?? 0,
        noticeBottom: notice?.getBoundingClientRect().bottom ?? 0,
        filtersTop: filters?.getBoundingClientRect().top ?? -1,
        toggleBottom: toggle?.getBoundingClientRect().bottom ?? 0,
        bottomTop: bottom?.getBoundingClientRect().top ?? 0,
        scrollY: window.scrollY,
      };
    });
    expect(scrolled.scrollY).toBeGreaterThan(200);
    expect(scrolled.headerBottom).toBeLessThanOrEqual(0);
    expect(scrolled.noticeBottom).toBeLessThanOrEqual(0);
    expect(scrolled.filtersTop).toBeGreaterThanOrEqual(-1);
    expect(scrolled.filtersTop).toBeLessThanOrEqual(1);
    expect(scrolled.toggleBottom).toBeLessThanOrEqual(scrolled.bottomTop + 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);

    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.locator("[data-site-header]")).toBeVisible();
    expect(await page.locator("[data-site-header]").evaluate((node) => node.getBoundingClientRect().top)).toBeGreaterThanOrEqual(-1);

    await page.evaluate(() => window.scrollTo(0, 640));
    const beforeLeave = await page.evaluate(() => window.scrollY);
    await page.locator("#listing-results a[href^='/listings/']").first().evaluate((node: HTMLAnchorElement) => node.click());
    await expect(page).toHaveURL(/\/listings\/.+/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole("button", { name: /List ·/ })).toBeVisible();
    await expect(page.locator("#listing-results").getByText(/\d+ sample homes?/)).toBeVisible();
    await expect.poll(async () => page.evaluate(() => window.scrollY)).toBeGreaterThan(beforeLeave - 40);
    const restored = await page.evaluate(() => window.scrollY);
    expect(Math.abs(restored - beforeLeave)).toBeLessThan(40);

    await guards.assertClean();
  });

  test("phone header scrolls away and desktop scrolling matches main", async ({ page }) => {
    const guards = attachRuntimeGuards(page);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const phoneHeader = page.locator("[data-site-header]");
    await expect(phoneHeader).toBeVisible();
    expect(await phoneHeader.evaluate((node) => getComputedStyle(node).position)).toBe("relative");
    await page.evaluate(() => window.scrollTo(0, 900));
    const phoneAfter = await phoneHeader.evaluate((node) => {
      const box = node.getBoundingClientRect();
      return { top: box.top, bottom: box.bottom };
    });
    expect(phoneAfter.bottom).toBeLessThanOrEqual(0);
    expect(phoneAfter.top).toBeLessThan(0);

    await page.setViewportSize({ width: 1024, height: 800 });
    await page.goto("/");
    const desktopHeader = page.locator("[data-site-header]");
    await expect(desktopHeader).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 900));
    const desktopAfter = await desktopHeader.evaluate((node) => {
      const box = node.getBoundingClientRect();
      return { top: box.top, scrollY: window.scrollY };
    });
    expect(desktopAfter.scrollY).toBe(900);
    expect(desktopAfter.top).toBeLessThan(-800);

    await guards.assertClean();
  });

  test("desktop header fits at 1024px for signed-out and signed-in menus", async ({ page }) => {
    test.setTimeout(90_000);
    const guards = attachRuntimeGuards(page);
    await page.setViewportSize({ width: 1024, height: 800 });

    async function assertHeaderFit(signedIn: boolean) {
      await page.goto("/");
      await expect(page.locator("[data-site-header] [data-brokered-by]")).toHaveText("Brokered by");
      await expect(page.getByRole("link", { name: "Gondova" }).first()).toBeVisible();
      const sessionNav = page.locator(".site-header-nav");
      await expect(sessionNav).toBeVisible();
      if (signedIn) {
        await expect(sessionNav.locator('[data-session-signed-in="true"]')).toBeVisible();
        await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
      } else {
        await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
      }

      const metrics = await page.evaluate(() => {
        const header = document.querySelector("[data-site-header]");
        const lockup = document.querySelector('[data-brand-lockup="header"]');
        const kw = lockup?.querySelector("[data-kw-logo]");
        const label = lockup?.querySelector("[data-brokered-by]");
        const controls = [...document.querySelectorAll(".site-header-nav a, .site-header-nav button")];
        const boxes = controls.map((node) => {
          const box = node.getBoundingClientRect();
          return {
            text: node.textContent?.trim() ?? "",
            left: box.left,
            right: box.right,
            top: box.top,
            bottom: box.bottom,
            width: box.width,
            height: box.height,
          };
        });
        const tops = [...new Set(boxes.map((box) => Math.round(box.top)))];
        const overlaps = (a: DOMRect, b: { left: number; right: number; top: number; bottom: number }) =>
          a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
        const kwBox = kw instanceof HTMLElement ? kw.getBoundingClientRect() : null;
        const labelBox = label instanceof HTMLElement ? label.getBoundingClientRect() : null;
        return {
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          headerHeight: header?.getBoundingClientRect().height ?? 0,
          wrapRows: tops.length,
          controls: boxes,
          kwOverlap: kwBox ? boxes.filter((box) => overlaps(kwBox, box)).length : 1,
          labelOverlap: labelBox ? boxes.filter((box) => overlaps(labelBox, box)).length : 1,
          offscreen: boxes.filter((box) => box.left < 0 || box.right > document.documentElement.clientWidth + 1 || box.width < 1 || box.height < 1)
            .length,
        };
      });

      expect(metrics.overflow).toBeLessThanOrEqual(1);
      expect(metrics.wrapRows).toBe(1);
      expect(metrics.kwOverlap).toBe(0);
      expect(metrics.labelOverlap).toBe(0);
      expect(metrics.offscreen).toBe(0);
      expect(metrics.controls.length).toBeGreaterThanOrEqual(5);
      for (const control of metrics.controls) {
        expect(control.height).toBeGreaterThanOrEqual(44);
        await expect(page.locator(".site-header-nav").getByText(control.text, { exact: true }).first()).toBeVisible();
      }
    }

    await assertHeaderFit(false);
    await login(page, DEMO_ACCOUNTS.buyer);
    await assertHeaderFit(true);
    await logout(page);
    await login(page, DEMO_ACCOUNTS.agent);
    await assertHeaderFit(true);
    await logout(page);
    await login(page, DEMO_ACCOUNTS.admin);
    await assertHeaderFit(true);
    await guards.assertClean();
  });

  test("public routes render landmarks without console errors", async ({ page }) => {
    const guards = attachRuntimeGuards(page);
    for (const path of ["/", "/listings", "/cashback", "/login", "/how-it-works"]) {
      await page.goto(path);
      await expect(page.locator("main#content")).toBeVisible();
      await expect(page.getByRole("banner")).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    }
    await guards.assertClean();
  });
});
