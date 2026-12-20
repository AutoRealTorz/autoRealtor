import { expect, type Page } from "@playwright/test";
import { nextSharedShowingSlot } from "../../src/lib/time";

export const DEMO_PASSWORD = "demo1234";

export const DEMO_ACCOUNTS = {
  buyer: "avery@demo.gondova.ca",
  agent: "milan@demo.gondova.ca",
  camille: "camille@demo.gondova.ca",
  admin: "admin@demo.gondova.ca",
} as const;

const IGNORED_CONSOLE = [
  /Download the React DevTools/i,
  /tile\.openstreetmap\.org/i,
  /Failed to load resource/i,
  /net::ERR_/i,
  /favicon\.ico/i,
];

export function attachRuntimeGuards(page: Page) {
  const issues: string[] = [];

  page.on("pageerror", (error) => {
    issues.push(`pageerror: ${error.message}`);
  });

  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (IGNORED_CONSOLE.some((pattern) => pattern.test(text))) return;
    issues.push(`console: ${text}`);
  });

  return {
    issues,
    async assertClean() {
      expect(issues, issues.join("\n")).toEqual([]);
    },
  };
}

export async function login(page: Page, email: string, password = DEMO_PASSWORD) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

export async function logout(page: Page) {
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
}

export function uniqueEmail(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}@example.test`;
}

export function showingSlot(time = "11:00") {
  const slot = nextSharedShowingSlot();
  return { date: slot.date, time };
}

export async function fillGuestShowingForm(
  page: Page,
  input: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    date?: string;
    time?: string;
  },
) {
  const slot = showingSlot(input.time ?? "11:00");
  await page.locator('input[name="date1"]').fill(input.date ?? slot.date);
  await page.locator('select[name="time1"]').selectOption(input.time ?? slot.time);
  await page.getByLabel("First name").fill(input.firstName);
  await page.getByLabel("Last name").fill(input.lastName);
  await page.getByLabel("Email").fill(input.email);
  await page.getByLabel("Mobile").fill(input.phone ?? "902-555-0199");
  await page.locator('input[name="wwrei"]').check();
}

export async function disableMapAreaFilter(page: Page) {
  const mapArea = page.getByLabel("Map area").locator("visible=true");
  if (await mapArea.isChecked()) {
    await mapArea.uncheck();
  }
}

export async function waitForSearchResults(page: Page) {
  await expect(page.getByText(/sample homes?/i).first()).toBeVisible();
}
