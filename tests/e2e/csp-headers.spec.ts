import { expect, test } from "./fixtures";

const PAGES = ["/", "/listings", "/listings/south-end-harbourview"] as const;

test.describe("security headers and CSP", () => {
  for (const path of PAGES) {
    test(`${path} sends hardening headers and records zero CSP violations`, async ({ page }) => {
      const violations: string[] = [];
      await page.addInitScript(() => {
        const bucket: string[] = [];
        (window as Window & { __cspViolations?: string[] }).__cspViolations = bucket;
        document.addEventListener("securitypolicyviolation", (event) => {
          bucket.push(`${event.violatedDirective} ${event.blockedURI}`);
        });
      });

      const response = await page.goto(path, { waitUntil: "load" });
      expect(response?.ok()).toBeTruthy();
      const headers = response?.headers() ?? {};
      expect(headers["x-content-type-options"]).toBe("nosniff");
      expect(headers["x-frame-options"]).toBe("DENY");
      expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
      expect(headers["permissions-policy"]).toContain("camera=()");
      expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
      expect(headers["strict-transport-security"]).toContain("max-age=");

      if (path === "/listings") {
        await expect(page.getByText(/sample homes?/i).first()).toBeVisible();
      }
      if (path.startsWith("/listings/")) {
        await expect(page.getByRole("heading", { name: "88 Fictional Harbourview" })).toBeVisible();
      }

      const recorded = await page.evaluate(() => (window as Window & { __cspViolations?: string[] }).__cspViolations ?? []);
      violations.push(...recorded);
      expect(violations, violations.join("\n")).toEqual([]);
    });
  }

  test("login next= rejects protocol-relative and absolute redirects", async ({ page }) => {
    await page.goto("/login?next=https://evil.example");
    await expect(page.locator('input[name="next"]')).toHaveCount(0);

    await page.goto("/login?next=//evil.example");
    await expect(page.locator('input[name="next"]')).toHaveCount(0);

    await page.goto("/login?next=/buyer");
    const nextInputs = page.locator('input[name="next"]');
    await expect(nextInputs.first()).toHaveValue("/buyer");
    for (const value of await nextInputs.evaluateAll((nodes) => nodes.map((node) => (node as HTMLInputElement).value))) {
      expect(value).toBe("/buyer");
    }
  });
});
