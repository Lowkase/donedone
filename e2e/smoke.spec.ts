import { expect, test } from "@playwright/test";

import { visit } from "./support/accounts";

test("signed-out visitors are sent to sign-in", async ({ page }) => {
  await visit(page, "/settings");
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in with Google" })).toBeVisible();
});

test("the web app manifest is served", async ({ request }) => {
  const response = await request.get("/manifest.webmanifest");
  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({ name: "DoneDone", display: "standalone" });
});
