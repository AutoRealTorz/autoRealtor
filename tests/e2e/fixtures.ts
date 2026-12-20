import { test as base } from "@playwright/test";

let requestSeq = 0;

function nextClientIp() {
  requestSeq += 1;
  const a = Math.floor(requestSeq / 250) % 250;
  const b = (requestSeq % 250) + 1;
  return `198.51.${a}.${b}`;
}

export const test = base.extend({
  page: async ({ page }, use) => {
    await page.setExtraHTTPHeaders({ "x-forwarded-for": nextClientIp() });
    await use(page);
  },
  request: async ({ request }, use) => {
    await use(request);
  },
});

export { expect } from "@playwright/test";
