import { expect, test } from "./fixtures";

test.describe("public SEO and AEO surfaces", () => {
  test("homepage has a canonical URL and buyer cashback metadata", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Halifax and Nova Scotia home buyer platform/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://gondova.ca");
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      /25% of the buy-side commission/,
    );
    await expect(page.locator('meta[name="description"]')).not.toHaveAttribute("content", /Portfolio demo|Sample data/i);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", "https://gondova.ca");
    const agentJsonLd = await page.locator('script[type="application/ld+json"]').nth(1).evaluate((node) => node.textContent ?? "");
    expect(agentJsonLd).toContain("RealEstateAgent");
    expect(agentJsonLd).toContain("LocalBusiness");
    expect(agentJsonLd).toContain("Keller Williams Select Realty");
    expect(agentJsonLd).toContain("902-980-0070");
    expect(agentJsonLd).toContain("222 Waterfront Drive, Suite 106");
  });

  test("login, register, and listings do not inherit homepage social tags", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /nofollow/);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", "https://gondova.ca/login");
    await expect(page.locator('meta[name="description"]')).not.toHaveAttribute("content", /Portfolio demo/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /Sign in to a Gondova/);

    await page.goto("/register");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", "https://gondova.ca/register");
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /Create a Gondova buyer account/);

    await page.goto("/listings");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://gondova.ca/listings");
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", "https://gondova.ca/listings");
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /Search Nova Scotia homes on Gondova/);
  });

  test("sitemap omits auth routes and llms.txt is plain text", async ({ request }) => {
    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.ok()).toBeTruthy();
    const sitemapBody = await sitemap.text();
    expect(sitemapBody).toContain("https://gondova.ca/cashback");
    expect(sitemapBody).toContain("https://gondova.ca/buyers/halifax");
    expect(sitemapBody).not.toContain("https://gondova.ca/login");
    expect(sitemapBody).not.toContain("https://gondova.ca/register");

    const llms = await request.get("/llms.txt");
    expect(llms.ok()).toBeTruthy();
    expect(llms.headers()["content-type"]).toMatch(/text\/plain/);
    const body = await llms.text();
    expect(body).toContain("Milan Gonda");
    expect(body).toContain("Keller Williams Select Realty");
    expect(body).toContain("25% of the buy-side commission");
    expect(body).toContain("$2,500");
    expect(body).toContain("SIRVA");
    expect(body).not.toMatch(/\bREALTORS?\b/);
  });
});
