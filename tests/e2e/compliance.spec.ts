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

  test("header shows the brokerage name larger than the Gondova wordmark on every public page", async ({ page }) => {
    for (const path of ["/", "/how-it-works", "/listings", "/cashback", "/faq"]) {
      await page.goto(path);
      const header = page.getByRole("banner");
      const brokerage = header.locator("[data-brokerage-name]");
      await expect(brokerage).toHaveText("Keller Williams Select Realty");
      const sizes = await header.evaluate((node) => {
        const brokerageName = node.querySelector("[data-brokerage-name]");
        const wordmark = [...node.querySelectorAll("span")].find((item) => item.textContent === "Gondova");
        const licensee = [...node.querySelectorAll("p")].find((item) => /Milan Gonda/.test(item.textContent ?? ""));
        return {
          brokerage: brokerageName ? Number.parseFloat(getComputedStyle(brokerageName).fontSize) : 0,
          wordmark: wordmark ? Number.parseFloat(getComputedStyle(wordmark).fontSize) : 0,
          licensee: licensee ? Number.parseFloat(getComputedStyle(licensee).fontSize) : 0,
        };
      });
      expect(sizes.brokerage).toBeGreaterThan(sizes.wordmark);
      if (sizes.licensee) expect(sizes.brokerage).toBeGreaterThan(sizes.licensee);
    }

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    await expect(page.getByRole("banner").locator("[data-brokerage-name]")).toBeVisible();
    const mobileSizes = await page.getByRole("banner").evaluate((node) => {
      const brokerageName = node.querySelector("[data-brokerage-name]");
      const wordmark = [...node.querySelectorAll("span")].find((item) => item.textContent === "Gondova");
      return {
        brokerage: brokerageName ? Number.parseFloat(getComputedStyle(brokerageName).fontSize) : 0,
        wordmark: wordmark ? Number.parseFloat(getComputedStyle(wordmark).fontSize) : 0,
      };
    });
    expect(mobileSizes.brokerage).toBeGreaterThan(mobileSizes.wordmark);
  });

  test("footer drops independent wording and states the Nova Scotia territory", async ({ page }) => {
    await page.goto("/");
    const footer = page.locator("footer");
    await expect(footer).toContainText("Gondova is a portfolio demo for Milan Gonda");
    await expect(footer).not.toContainText("independent");
    await expect(footer).toContainText("Milan Gonda is authorized to trade in real estate in the province of Nova Scotia.");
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
