import { expect, test, type Page } from "@playwright/test";

import { signIn, visit } from "./support/accounts";

async function createList(page: Page, name: string, kind: "Checklist" | "Inventory") {
  await visit(page, "/lists");
  await page.getByRole("button", { name: "New list" }).first().click();
  await page.getByLabel("Name").fill(name);
  await page.getByText(kind, { exact: true }).click();
  await page.getByRole("button", { name: "Create list" }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
}

async function addItem(page: Page, text: string) {
  const input = page.locator("#add-item");
  await input.fill(text);
  await input.press("Enter");
}

test("a checklist: add, tick, reorder and clear", async ({ page }) => {
  await signIn(page, "admin");
  const name = `Errands ${Date.now()}`;
  await createList(page, name, "Checklist");
  await expect(page.getByText("Private", { exact: true }).filter({ visible: true })).toBeVisible();

  for (const item of ["Milk", "Stamps", "Batteries"]) await addItem(page, item);
  await expect(page.getByRole("button", { name: "Batteries", exact: true })).toBeVisible();

  // Reorder with the keyboard: move Batteries above Milk.
  const handle = page.getByRole("button", { name: "Reorder Batteries" });
  // New items become draggable once the server has saved them.
  await expect(handle).toHaveAttribute("aria-disabled", "false");
  await handle.focus();
  for (const key of ["Space", "ArrowUp", "ArrowUp", "Space"]) {
    await page.keyboard.press(key);
    await page.waitForTimeout(200); // let the drag animation settle between moves
  }
  await expect(page.getByRole("button", { name: /^Reorder / }).first()).toHaveAccessibleName(
    "Reorder Batteries",
  );

  await page.getByRole("checkbox", { name: "Tick Stamps" }).click();
  await expect(page.getByRole("heading", { name: "Ticked (1)" })).toBeVisible();
  await page.getByRole("button", { name: "Clear ticked" }).click();
  await expect(page.getByRole("button", { name: "Stamps", exact: true })).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole("button", { name: /^Reorder / }).first()).toHaveAccessibleName(
    "Reorder Batteries",
  );
});

test("a private list is invisible to other members", async ({ browser }) => {
  const admin = await browser.newPage();
  await signIn(admin, "admin");
  const name = `Secret ${Date.now()}`;
  await createList(admin, name, "Checklist");
  const url = admin.url();

  const member = await browser.newPage();
  await signIn(member, "member");
  await visit(member, "/lists");
  await expect(member.getByRole("heading", { level: 1, name: "Lists" })).toBeVisible();
  await expect(member.getByText(name)).toHaveCount(0);
  await visit(member, url);
  await expect(member.getByRole("heading", { name: "That page isn’t here" })).toBeVisible();
});

test("an inventory: quick add, paste import, used up and undo", async ({ page }) => {
  await signIn(page, "admin");
  const name = `Freezer ${Date.now()}`;
  await createList(page, name, "Inventory");
  await expect(page.getByText("Shared", { exact: true }).filter({ visible: true })).toBeVisible();

  await addItem(page, "2 bags peas");
  await expect(page.getByRole("button", { name: "peas 2 bags", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Paste list" }).click();
  await page.getByLabel("Pasted list").fill("- peas (1 bag)\n- chili\n- ice cream");
  await page.getByRole("button", { name: "Preview changes" }).click();
  await expect(page.getByRole("heading", { name: "Adding (2)" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Amount changing (1)" })).toBeVisible();
  await page.getByRole("button", { name: `Update ${name}` }).click();

  await expect(page.getByRole("button", { name: "chili", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "peas 1 bag", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Used up chili" }).click();
  await expect(page.getByRole("button", { name: "chili", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("button", { name: "chili", exact: true })).toBeVisible();
});

test("pin to Home, move to trash and restore", async ({ page }) => {
  await signIn(page, "admin");
  const name = `Pantry ${Date.now()}`;
  await createList(page, name, "Inventory");
  await addItem(page, "rice");

  await page.getByRole("button", { name: "List options" }).click();
  await page.getByRole("menuitem", { name: "Pin to Home" }).click();
  await expect(page.getByText("Pinned to Home")).toBeVisible();
  await visit(page, "/");
  await expect(page.getByRole("link", { name: new RegExp(name) })).toBeVisible();

  await page.getByRole("link", { name: new RegExp(name) }).click();
  await page.getByRole("button", { name: "List options" }).click();
  await page.getByRole("menuitem", { name: "Move to trash" }).click();
  await expect(page).toHaveURL(/\/lists$/);
  await expect(page.getByRole("link", { name: new RegExp(name) })).toHaveCount(0);

  await visit(page, "/lists/trash");
  await page
    .getByRole("listitem")
    .filter({ hasText: name })
    .getByRole("button", { name: "Restore" })
    .click();
  await expect(page.getByText("List restored")).toBeVisible();
  await visit(page, "/lists");
  await expect(page.getByRole("link", { name: new RegExp(name) })).toBeVisible();
});
