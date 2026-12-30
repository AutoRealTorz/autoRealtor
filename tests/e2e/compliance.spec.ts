import { expect, test } from "./fixtures";

test.describe("public compliance surfaces", () => {
  test("home, FAQ, and how-it-works avoid the CREA trademark and disclose cashback rules", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Book the showing with Milan Gonda." })).toBeVisible();
    await expect(page.getByText(/Showing requests on Gondova are handled by Milan Gonda/i).first()).toBeVisible();
    await expect(page.getByText(/licensed real estate salesperson with Keller Williams Select Realty/i).first()).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/We find the agent/i);
    await expect(page.locator("body")).not.toContainText(/Milan Gonda · 4\.9/);
    await expect(page.locator("body")).not.toContainText(/highest rating/i);
    await expect(page.locator("body")).not.toContainText(/REALTOR|REALTORS/);
    await expect(page.getByText(/written buyer representation agreement/i).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: /25% of the buy-side commission/i })).toBeVisible();
    await expect(page.getByText(/default 2% rate/i).first()).toBeVisible();
    await expect(page.getByText(/Verify the actual buy-side commission and rebate amount with a licensed real estate agent/i).first()).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/half of the buy-side|50% buy-side|2\.5%|a quarter of the commission|one quarter of the commission/i);

    await page.goto("/how-it-works");
    await expect(page.getByText(/Showing requests on Gondova are handled by Milan Gonda/i).first()).toBeVisible();
    await expect(page.getByText(/each agent will be shown with their own brokerage/i).first()).toBeVisible();
    await expect(page.getByText(/lender approval/i).first()).toBeVisible();
    await expect(page.getByText(/written buyer representation agreement/i).first()).toBeVisible();
    await expect(page.getByText(/25% of the buy-side commission/i).first()).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/REALTOR|REALTORS/);

    await page.goto("/faq");
    await expect(page.getByText(/future CREA DDF listing feed/i).first()).toBeVisible();
    await expect(page.getByText(/25% of the buy-side commission/i).first()).toBeVisible();
    await expect(page.getByText(/starts at 2%/i).first()).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/REALTOR|REALTORS/);
  });

  test("cashback, privacy, and terms pages carry the required disclosures", async ({ page }) => {
    await page.goto("/cashback");
    await expect(page.getByRole("heading", { name: /25% of the buy-side commission/i })).toBeVisible();
    await expect(page.getByText(/estimates only/i).first()).toBeVisible();
    await expect(page.getByText(/starts at 2%/i).first()).toBeVisible();
    await expect(page.getByText(/Verify the actual buy-side commission and rebate amount with a licensed real estate agent/i).first()).toBeVisible();
    await expect(page.getByText(/lender approval/i).first()).toBeVisible();
    await expect(page.getByText(/Keller Williams Select Realty/i).first()).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/half of the buy-side|50% buy-side|2\.5%/i);

    await page.goto("/cashback/terms");
    await expect(page.getByText(/25% of the buy-side commission/i).first()).toBeVisible();
    await expect(page.getByText(/broker or managing associate broker must approve the rebate in writing/i).first()).toBeVisible();
    await expect(page.getByText(/Verify the actual buy-side commission and rebate amount with a licensed real estate agent/i).first()).toBeVisible();

    await page.goto("/privacy");
    await expect(page.getByText(/PIPEDA/i).first()).toBeVisible();
    await expect(page.getByText(/Resend/i).first()).toBeVisible();
    await expect(page.getByText(/Twilio/i).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your rights" })).toBeVisible();

    await page.goto("/terms");
    await expect(page.getByText(/written buyer representation agreement/i).first()).toBeVisible();
    await expect(page.getByText(/sample Nova Scotia listings/i).first()).toBeVisible();
  });

  test("sample listing pages cannot be mistaken for live inventory", async ({ page }) => {
    await page.goto("/listings/south-end-harbourview");
    await expect(page.getByText(/Sample listing/i).filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByText(/not for sale/i).first()).toBeVisible();
    await expect(page.getByText(/Estimates only/i).filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByText(/Sample brokerage Sample Peninsula Realty/i).first()).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/Listed by Keller Williams Select Realty/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /nofollow/);
    await expect(page.getByText(/Verify the actual buy-side commission and rebate amount with a licensed real estate agent/i).filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByLabel("Municipality").filter({ visible: true }).first()).toContainText("Halifax Regional Municipality");
  });

  test("header and footer show the official KW logo, clear space, and brokerage name in text", async ({ page }) => {
    const publicPaths = ["/", "/how-it-works", "/listings", "/cashback", "/faq", "/login", "/register", "/terms", "/privacy"];
    const licensee = "Milan Gonda, licensed salesperson with Keller Williams Select Realty";

    async function assertBrandLockup(scope: "header" | "footer") {
      const root = page.locator(`[data-brand-lockup="${scope}"]`);
      await expect(root).toBeVisible();
      const kw = root.locator("[data-kw-logo]");
      await expect(kw).toBeVisible();
      await expect(kw).toHaveAttribute("alt", "Keller Williams Select Realty");
      if (scope === "header") {
        await expect(page.getByRole("banner").getByText(licensee, { exact: true })).toBeVisible();
      }

      const label = root.locator("[data-brokered-by]");
      await expect(label).toHaveText("Brokered by");
      await expect(label).toBeVisible();
      await expect(root.getByRole("link", { name: "Gondova" })).toBeVisible();

      const metrics = await root.evaluate((node) => {
        const gondova = node.querySelector("[data-gondova-logo]");
        const mark = node.querySelector("[data-gondova-mark]");
        const wordmark = node.querySelector("[data-gondova-wordmark]");
        const logo = node.querySelector("[data-kw-logo]");
        const clear = node.querySelector("[data-kw-clear]");
        const brokered = node.querySelector("[data-brokered-by]");
        if (
          !(gondova instanceof HTMLElement) ||
          !(logo instanceof HTMLElement) ||
          !(clear instanceof HTMLElement) ||
          !(brokered instanceof HTMLElement)
        ) {
          return null;
        }
        const gondovaBox = gondova.getBoundingClientRect();
        const markBox = mark instanceof HTMLElement ? mark.getBoundingClientRect() : null;
        const wordmarkBox = wordmark instanceof HTMLElement ? wordmark.getBoundingClientRect() : null;
        const logoBox = logo.getBoundingClientRect();
        const clearBox = clear.getBoundingClientRect();
        const labelBox = brokered.getBoundingClientRect();
        const requiredClear = logoBox.width * 0.148;
        const overlaps = (a: DOMRect, b: DOMRect) =>
          a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
        const forbidden = [
          ...document.querySelectorAll(
            "header a, header button, header nav, header p, footer a, footer button, footer nav, footer p, [data-gondova-logo], [data-brokered-by]",
          ),
        ].filter((item) => item !== logo && !clear.contains(item) && item instanceof HTMLElement);
        const clearIntrusions = forbidden
          .map((item) => item.getBoundingClientRect())
          .filter((box) => box.width > 0 && box.height > 0 && overlaps(clearBox, box));
        const order = [...node.querySelectorAll("[data-gondova-logo], [data-brokered-by], [data-kw-logo]")].map((item) =>
          item.getAttribute("data-gondova-logo") !== null
            ? "gondova"
            : item.getAttribute("data-brokered-by") !== null
              ? "brokered"
              : "kw",
        );
        const stacked = logoBox.top >= gondovaBox.bottom - 1;
        const gapGondovaLabel = stacked ? labelBox.top - gondovaBox.bottom : labelBox.left - gondovaBox.right;
        const gapLabelKw = stacked ? logoBox.top - labelBox.bottom : logoBox.left - labelBox.right;
        const totalGap = stacked ? logoBox.top - gondovaBox.bottom : logoBox.left - gondovaBox.right;
        const previousTotal = stacked
          ? window.innerWidth >= 1024
            ? 46.8
            : 40.9
          : 118.7;
        const parseRgb = (value: string) => {
          const match = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
          return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
        };
        const luminance = (rgb: number[]) => {
          const channel = (value: number) => {
            const scaled = value / 255;
            return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
          };
          return 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);
        };
        const labelColor = parseRgb(getComputedStyle(brokered).color);
        const background = parseRgb(getComputedStyle(document.querySelector("header .bg-forest-950") ?? document.body).backgroundColor);
        const contrast =
          labelColor && background
            ? (Math.max(luminance(labelColor), luminance(background)) + 0.05) /
              (Math.min(luminance(labelColor), luminance(background)) + 0.05)
            : 0;
        return {
          gondovaWidth: gondovaBox.width,
          gondovaHeight: gondovaBox.height,
          markWidth: markBox?.width ?? 0,
          markHeight: markBox?.height ?? 0,
          wordmarkSize: wordmark instanceof HTMLElement ? Number.parseFloat(getComputedStyle(wordmark).fontSize) : 0,
          wordmarkWidth: wordmarkBox?.width ?? 0,
          kwWidth: logoBox.width,
          kwHeight: logoBox.height,
          kwRatio: logoBox.width / logoBox.height,
          kellerWilliamsWidth: logoBox.width * 0.475,
          requiredClear,
          clearTop: logoBox.top - clearBox.top,
          clearRight: clearBox.right - logoBox.right,
          clearBottom: clearBox.bottom - logoBox.bottom,
          clearLeft: logoBox.left - clearBox.left,
          screenLeft: logoBox.left,
          screenRight: document.documentElement.clientWidth - logoBox.right,
          clearIntrusions: clearIntrusions.length,
          labelSize: Number.parseFloat(getComputedStyle(brokered).fontSize),
          labelContrast: contrast,
          labelOverlapsLogo: overlaps(labelBox, logoBox),
          stacked,
          gapGondovaLabel,
          gapLabelKw,
          totalGap,
          previousTotal,
          labelLeft: labelBox.left,
          kwLeft: logoBox.left,
          order,
        };
      });

      expect(metrics).toBeTruthy();
      expect(metrics!.kwRatio).toBeGreaterThan(1542 / 334 - 0.05);
      expect(metrics!.kwRatio).toBeLessThan(1542 / 334 + 0.05);
      expect(metrics!.kellerWilliamsWidth).toBeGreaterThanOrEqual(72);
      expect(metrics!.gondovaWidth).toBeGreaterThan(metrics!.kwWidth);
      expect(metrics!.gondovaHeight).toBeGreaterThan(metrics!.kwHeight);
      expect(metrics!.clearRight).toBeGreaterThanOrEqual(metrics!.requiredClear - 1);
      expect(metrics!.clearBottom).toBeGreaterThanOrEqual(metrics!.requiredClear - 1);
      if (metrics!.stacked) {
        expect(metrics!.clearLeft).toBeGreaterThanOrEqual(metrics!.requiredClear - 1);
        expect(metrics!.clearTop).toBeGreaterThanOrEqual(5);
        expect(metrics!.clearTop).toBeLessThan(metrics!.requiredClear - 1);
      } else {
        expect(metrics!.clearTop).toBeGreaterThanOrEqual(metrics!.requiredClear - 1);
        expect(metrics!.clearLeft).toBeGreaterThanOrEqual(6);
        expect(metrics!.clearLeft).toBeLessThan(metrics!.requiredClear - 1);
      }
      expect(metrics!.screenLeft).toBeGreaterThanOrEqual(metrics!.requiredClear - 1);
      expect(metrics!.screenRight).toBeGreaterThanOrEqual(metrics!.requiredClear - 1);
      expect(metrics!.clearIntrusions).toBe(0);
      expect(metrics!.labelSize).toBeGreaterThanOrEqual(12);
      expect(metrics!.labelContrast).toBeGreaterThanOrEqual(4.5);
      expect(metrics!.labelOverlapsLogo).toBe(false);
      expect(metrics!.gapLabelKw).toBeLessThan(metrics!.gapGondovaLabel);
      expect(metrics!.totalGap).toBeLessThan(metrics!.previousTotal);
      if (metrics!.stacked) {
        expect(Math.abs(metrics!.labelLeft - metrics!.kwLeft)).toBeLessThanOrEqual(1);
      }
      expect(metrics!.order).toEqual(["gondova", "brokered", "kw"]);
    }

    for (const path of publicPaths) {
      await page.goto(path);
      await assertBrandLockup("header");
      if (path !== "/listings") {
        await assertBrandLockup("footer");
      } else {
        await expect(
          page.locator("#listing-results").getByText("Sample listings, ratings, and review counts are fictional. This is not a live listing feed."),
        ).toBeVisible();
      }
      await expect(page.getByText(licensee).first()).toBeVisible();
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await assertBrandLockup("header");
    await assertBrandLockup("footer");
    const licenseeSize = await page.locator("[data-licensee-line]").evaluate((node) => Number.parseFloat(getComputedStyle(node).fontSize));
    expect(licenseeSize).toBeGreaterThanOrEqual(12);
  });

  test("footer states the portfolio role, Nova Scotia territory, sample data, and KW ownership", async ({ page }) => {
    await page.goto("/");
    const footer = page.locator("footer");
    await expect(footer).toContainText(
      "Gondova is a portfolio demo by Milan Gonda, a licensed real estate salesperson with Keller Williams Select Realty, Halifax, Nova Scotia. Not an official Keller Williams product.",
    );
    await expect(footer).toContainText("Milan Gonda is authorized to trade in real estate in the province of Nova Scotia.");
    await expect(footer).toContainText("Sample listings, ratings, and review counts are fictional. This is not a live listing feed.");
    await expect(footer.getByRole("link", { name: "Why sample data?" })).toHaveAttribute("href", "/faq");
    await expect(footer).toContainText("Each office is independently owned and operated.");
    await expect(footer.getByRole("link", { name: "Rebate terms" })).toHaveAttribute("href", "/cashback/terms");
  });

  test("buyer registration keeps WWREI required and marketing unchecked", async ({ page }) => {
    await page.goto("/register");
    const wwrei = page.locator('input[name="wwrei"]');
    await expect(wwrei).toBeVisible();
    await expect(wwrei).not.toBeChecked();
    await expect(page.locator('input[name="marketingConsent"]')).toHaveCount(0);
  });
});
