import type { Page } from "@playwright/test";

/** Test accounts invited by supabase/seed.sql. Local stack only. */
export const ACCOUNTS = {
  admin: { email: "alex@example.test", name: "alex" },
  member: { email: "sam@example.test", name: "sam" },
} as const;

export const TEST_PASSWORD = process.env.E2E_PASSWORD ?? "local-test-password-1";

/** Opens a page and waits until it's interactive (see HydrationMarker). */
export async function visit(page: Page, path: string) {
  await page.goto(path);
  await waitForApp(page);
}

export async function waitForApp(page: Page) {
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
}

export async function signIn(page: Page, account: keyof typeof ACCOUNTS) {
  await visit(page, "/sign-in");
  await page.getByLabel("Email").fill(ACCOUNTS[account].email);
  await page.getByLabel("Password").fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Sign in with test account" }).click();
  await page.waitForURL("/");
  await waitForApp(page);
}

/** Adds an item with a list's add box, once that box is interactive. */
export async function addWithBar(page: Page, text: string) {
  const input = page.locator("form[data-ready] #add-item");
  await input.fill(text);
  await input.press("Enter");
}

/** Waits until the page's streamed section is interactive (see SectionReady). */
export async function waitForSection(page: Page) {
  await page.locator("[data-section-ready][data-ready]").waitFor({ state: "attached" });
}
