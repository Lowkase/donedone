import { expect, test } from "@playwright/test";

import { signIn, visit } from "./support/accounts";

test("an admin signs in, navigates, and manages invites", async ({ page, isMobile }) => {
  await signIn(page, "admin");
  await expect(page.getByRole("heading", { level: 1, name: "Hi, alex" })).toBeVisible();

  const nav = page.getByRole("navigation", { name: "Main" }).filter({ visible: true });
  await nav.getByRole("link", { name: "Recipes" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Recipes" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Recipes" })).toHaveAttribute("aria-current", "page");
  if (isMobile) await expect(nav).toHaveClass(/fixed/);

  // Trash: in the sidebar on larger screens, behind "More" on phones (D68).
  if (isMobile) {
    await nav.getByRole("button", { name: "More" }).click();
    await page
      .getByRole("navigation", { name: "More" })
      .getByRole("link", { name: "Trash" })
      .click();
    await expect(nav.getByRole("button", { name: "More" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  } else {
    await nav.getByRole("link", { name: "Trash" }).click();
    await expect(nav.getByRole("link", { name: "Trash" })).toHaveAttribute("aria-current", "page");
  }
  await expect(page.getByRole("heading", { level: 1, name: "Trash" })).toBeVisible();

  await visit(page, "/settings");
  await expect(page.getByRole("heading", { name: "Members" })).toBeVisible();

  const email = `guest-${Date.now()}@example.test`;
  await page.getByLabel("Google account email").fill(email);
  await page.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(page.getByText(email, { exact: true })).toBeVisible();

  await page.getByRole("button", { name: `Cancel invite for ${email}` }).click();
  await expect(page.getByText(email, { exact: true })).toHaveCount(0);
});

test("a member cannot see invites or manage members", async ({ page }) => {
  await signIn(page, "member");
  await visit(page, "/settings");
  await expect(page.getByRole("heading", { name: "Members" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Invite someone" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Manage / })).toHaveCount(0);
});

test("signing out returns to the sign-in page", async ({ page }) => {
  await signIn(page, "member");
  await visit(page, "/settings");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await visit(page, "/");
  await expect(page).toHaveURL(/\/sign-in$/);
});
