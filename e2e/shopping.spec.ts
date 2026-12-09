import { expect, test } from "@playwright/test";

import { addWithBar, signIn, visit } from "./support/accounts";

const item = (page: import("@playwright/test").Page, name: string) =>
  page.getByRole("button", { name, exact: true });

test("shopping: add with an amount, tag a store and filter by it", async ({ page }) => {
  await signIn(page, "admin");
  await visit(page, "/shopping");
  const stamp = Date.now();
  const milk = `milk ${stamp}`;
  const store = `E2E Store ${stamp}`;

  await addWithBar(page, `2 L ${milk}`);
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
  await addWithBar(page, `soap ${stamp}`);
  await expect(item(page, `soap ${stamp}`)).toBeVisible();
  await page.getByRole("button", { name: /^All/ }).click();
  await expect(page.getByText(store, { exact: true }).filter({ visible: true })).toHaveCount(2);
});

test("shopping: grouped by category in store order, and moves are remembered", async ({ page }) => {
  await signIn(page, "admin");
  await visit(page, "/shopping");
  const stamp = Date.now();
  const bananas = `e2e bananas ${stamp}`;
  const chips = `e2e chips ${stamp}`;
  const section = (name: string) => page.getByRole("region", { name, exact: true });

  await addWithBar(page, bananas);
  await addWithBar(page, chips);
  await expect(section("Produce").getByRole("button", { name: bananas })).toBeVisible();
  await expect(section("Snacks and drinks").getByRole("button", { name: chips })).toBeVisible();

  // Produce comes before snacks, as in the store (D72).
  const headings = await page.getByRole("heading", { level: 2 }).allTextContents();
  expect(headings.indexOf("Produce")).toBeLessThan(headings.indexOf("Snacks and drinks"));

  // Move the chips to Pantry; the household remembers it for next time.
  await expect(page.getByRole("checkbox", { name: `Tick ${chips}` })).toBeEnabled();
  await item(page, chips).click();
  await page.getByLabel("Category").selectOption({ label: "Pantry" });
  await page.getByRole("button", { name: "Save" }).click();
  await expect(section("Pantry").getByRole("button", { name: chips })).toBeVisible();

  await page.getByRole("checkbox", { name: `Tick ${chips}` }).click();
  await page.getByRole("button", { name: "Clear ticked" }).click();
  await expect(item(page, chips)).toHaveCount(0);
  await addWithBar(page, chips);
  await expect(section("Pantry").getByRole("button", { name: chips })).toBeVisible();

  // Ticked items leave their category for "In the cart".
  await page.getByRole("checkbox", { name: `Tick ${bananas}` }).click();
  await expect(section("Produce").getByRole("button", { name: bananas })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /^In the cart/ })).toBeVisible();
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
  await addWithBar(samPage, eggs);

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
  // The Add button on Home's shopping card (D69); larger screens also have one in the sidebar.
  await page.getByRole("main").getByRole("button", { name: "Add to shopping list" }).click();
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
  await addWithBar(page, butter);
  const addButton = page.getByRole("button", { name: `Add ${butter} to the shopping list` });
  await expect(addButton).toBeEnabled();
  await addButton.click();
  await expect(page.getByText(`Added ${butter} to the shopping list`)).toBeVisible();

  await visit(page, "/shopping");
  await expect(item(page, butter)).toBeVisible();
});
