import { expect, test } from "@playwright/test";

import { signIn, visit } from "./support/accounts";

const item = (page: import("@playwright/test").Page, name: string) =>
  page.getByRole("button", { name, exact: true });

test("shopping: add with an amount, tag a store and filter by it", async ({ page }) => {
  await signIn(page, "admin");
  await visit(page, "/shopping");
  const stamp = Date.now();
  const milk = `milk ${stamp}`;
  const store = `E2E Store ${stamp}`;

  await page.locator("#add-item").fill(`2 L ${milk}`);
  await page.locator("#add-item").press("Enter");
  await expect(item(page, `${milk} 2 L`)).toBeVisible();

  // Wait until saved, then tag it with a new store.
  await expect(page.getByRole("checkbox", { name: `Tick ${milk}` })).toBeEnabled();
  await item(page, `${milk} 2 L`).click();
  await page.getByLabel("Store").selectOption({ label: "Add a store…" });
  await page.locator("#itemStore-new").fill(store);
  await page.getByRole("button", { name: "Add", exact: true }).click();
  // The dropdown comes back once the store is saved, with it selected.
  await expect(page.locator("select#itemStore")).toHaveValue(/.+/);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(store, { exact: true }).filter({ visible: true })).toBeVisible();

  // Filter to the store; adding now tags the item with it.
  await page.getByRole("button", { name: new RegExp(`^${store}`) }).click();
  await page.locator("#add-item").fill(`soap ${stamp}`);
  await page.locator("#add-item").press("Enter");
  await expect(item(page, `soap ${stamp}`)).toBeVisible();
  await page.getByRole("button", { name: /^All/ }).click();
  await expect(page.getByText(store, { exact: true }).filter({ visible: true })).toHaveCount(2);
});

test("shopping: changes appear live for everyone in the household", async ({ browser }) => {
  const alexPage = await browser.newPage();
  const samPage = await browser.newPage();
  await signIn(alexPage, "admin");
  await signIn(samPage, "member");
  await visit(alexPage, "/shopping");
  await visit(samPage, "/shopping");
  for (const p of [alexPage, samPage])
    await p.locator("html[data-live]").waitFor({ state: "attached" });
  await expect(samPage.getByRole("heading", { level: 1, name: "Shopping" })).toBeVisible();

  const eggs = `eggs ${Date.now()}`;
  await samPage.locator("#add-item").fill(eggs);
  await samPage.locator("#add-item").press("Enter");

  // No reload on Alex's side.
  await expect(item(alexPage, eggs)).toBeVisible({ timeout: 10_000 });

  await alexPage.getByRole("checkbox", { name: `Tick ${eggs}` }).click();
  await expect(samPage.getByRole("checkbox", { name: `Untick ${eggs}` })).toBeVisible({
    timeout: 10_000,
  });
});

test("quick add from Home puts items on the shopping list", async ({ page }) => {
  await signIn(page, "admin");
  const bananas = `bananas ${Date.now()}`;
  await page
    .getByRole("button", { name: "Add to shopping list" })
    .filter({ visible: true })
    .click();
  await page.getByLabel("Item").fill(bananas);
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText(`Added ${bananas} to the shopping list`)).toBeVisible();
  await page.getByRole("button", { name: "Done" }).click();

  await visit(page, "/shopping");
  await expect(item(page, bananas)).toBeVisible();
  await visit(page, "/lists");
  await expect(page.getByRole("link", { name: /Shopping list/ })).toHaveCount(0);
});

test("inventory items can be added to the shopping list", async ({ page }) => {
  await signIn(page, "admin");
  const name = `Fridge ${Date.now()}`;
  await visit(page, "/lists");
  await page.getByRole("button", { name: "New list" }).first().click();
  await page.getByLabel("Name").fill(name);
  await page.getByText("Inventory", { exact: true }).click();
  await page.getByRole("button", { name: "Create list" }).click();

  const butter = `butter ${Date.now()}`;
  await page.locator("#add-item").fill(butter);
  await page.locator("#add-item").press("Enter");
  const addButton = page.getByRole("button", { name: `Add ${butter} to the shopping list` });
  await expect(addButton).toBeEnabled();
  await addButton.click();
  await expect(page.getByText(`Added ${butter} to the shopping list`)).toBeVisible();

  await visit(page, "/shopping");
  await expect(item(page, butter)).toBeVisible();
});
