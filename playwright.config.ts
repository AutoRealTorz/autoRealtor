import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.E2E_PORT || 3001);
const baseURL = process.env.PLAYWRIGHT_BASE_URL || `http://127.0.0.1:${port}`;
const databaseUrl = process.env.DATABASE_URL || "file:./e2e.db";
const authSecret =
  process.env.AUTH_SECRET && process.env.AUTH_SECRET !== "dev-only-change-me-before-any-real-deployment"
    ? process.env.AUTH_SECRET
    : "e2e-only-secret-not-for-production";

const serverEnv = {
  ...process.env,
  DATABASE_URL: databaseUrl,
  AUTH_SECRET: authSecret,
  NEXT_PUBLIC_DEMO_MODE: "true",
  GONDOVA_SEED_FICTIONAL_AGENTS: "true",
  REQUIRE_PHONE_VERIFICATION: "false",
};

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "off",
    viewport: { width: 1280, height: 800 },
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: process.env.CI
      ? `npx next start --hostname 127.0.0.1 --port ${port}`
      : `node scripts/e2e-setup.mjs && npx next build && npx next start --hostname 127.0.0.1 --port ${port}`,
    url: `${baseURL}/api/health`,
    reuseExistingServer: false,
    timeout: 300_000,
    env: {
      ...serverEnv,
      NEXT_DIST_DIR: process.env.CI ? ".next" : ".next-e2e",
    },
  },
});
