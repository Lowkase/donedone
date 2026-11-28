import type { Page } from "@playwright/test";

/** Test accounts invited by supabase/seed.sql. Local stack only. */
export const ACCOUNTS = {
  admin: { email: "alex@example.test", name: "alex" },
  member: { email: "sam@example.test", name: "sam" },
} as const;

export const TEST_PASSWORD = process.env.E2E_PASSWORD ?? "local-test-password-1";

export async function signIn(page: Page, account: keyof typeof ACCOUNTS) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(ACCOUNTS[account].email);
  await page.getByLabel("Password").fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Sign in with test account" }).click();
  await page.waitForURL("/");
}
