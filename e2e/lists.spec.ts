import { expect, test, type Page } from "@playwright/test";

import { addWithBar, signIn, visit } from "./support/accounts";

async function createList(page: Page, name: string, kind: "Checklist" | "Inventory") {
  await visit(page, "/lists");
  await page.getByRole("button", { name: "New list" }).first().click();
  await page.getByLabel("Name").fill(name);
  await page.getByText(kind, { exact: true }).click();
  await page.getByRole("button", { name: "Create list" }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
}

const addItem = addWithBar;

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

  await visit(page, "/trash");
  await page
    .getByRole("listitem")
    .filter({ hasText: name })
    .getByRole("button", { name: "Restore" })
    .click();
  await expect(page.getByText("List restored")).toBeVisible();
  await visit(page, "/lists");
  await expect(page.getByRole("link", { name: new RegExp(name) })).toBeVisible();
});

test("reorder pinned lists on Home", async ({ page }) => {
  await signIn(page, "admin");
  const stamp = Date.now();
  const first = `Pin first ${stamp}`;
  const second = `Pin second ${stamp}`;
  for (const name of [first, second]) {
    await createList(page, name, "Checklist");
    await page.getByRole("button", { name: "List options" }).click();
    await page.getByRole("menuitem", { name: "Pin to Home" }).click();
    await expect(page.getByText("Pinned to Home")).toBeVisible();
  }

  const pinnedOrder = async () => {
    const links = page.getByRole("region", { name: "Pinned lists" }).getByRole("link");
    // Home streams in; wait for both cards before reading their order.
    for (const name of [first, second]) {
      await expect(links.filter({ hasText: name })).toBeVisible();
    }
    const names = await links.allTextContents();
    return [first, second].sort(
      (a, b) => names.findIndex((n) => n.includes(a)) - names.findIndex((n) => n.includes(b)),
    );
  };

  await visit(page, "/");
  expect(await pinnedOrder()).toEqual([first, second]);

  await page.getByRole("button", { name: "Reorder" }).click();
  const dialog = page.getByRole("dialog", { name: "Reorder pinned lists" });
  // Move the second one up until it sits above the first, wherever other pins are.
  const rows = dialog.getByRole("listitem");
  const position = async (name: string) =>
    (await rows.allTextContents()).findIndex((text) => text.includes(name));
  while ((await position(second)) > (await position(first))) {
    await dialog.getByRole("button", { name: `Move ${second} up` }).click();
  }
  await dialog.getByRole("button", { name: "Save order" }).click();
  await expect(dialog).toHaveCount(0);

  await page.reload();
  expect(await pinnedOrder()).toEqual([second, first]);
});

test("expand a pinned list on Home and it stays expanded", async ({ page }) => {
  await signIn(page, "admin");
  const name = `Long list ${Date.now()}`;
  await createList(page, name, "Checklist");
  const items = ["One", "Two", "Three", "Four", "Five", "Six"];
  for (const item of items) await addItem(page, item);
  await expect(page.getByRole("button", { name: "Six", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "List options" }).click();
  await page.getByRole("menuitem", { name: "Pin to Home" }).click();
  await expect(page.getByText("Pinned to Home")).toBeVisible();

  await visit(page, "/");
  const card = page.getByRole("listitem").filter({ has: page.getByRole("link", { name }) });
  await expect(card.getByText("Four", { exact: true })).toBeVisible();
  await expect(card.getByText("Six", { exact: true })).toHaveCount(0);

  await card.getByRole("button", { name: `Show all 6 items in ${name}` }).click();
  await expect(card.getByText("Six", { exact: true })).toBeVisible();

  // Remembered for next time.
  await expect(async () => {
    await page.reload();
    await expect(card.getByText("Six", { exact: true })).toBeVisible({ timeout: 2_000 });
  }).toPass();

  await card.getByRole("button", { name: "Show less" }).click();
  await expect(card.getByText("Six", { exact: true })).toHaveCount(0);
});

test("give a list a colour; it shows on the list and its card", async ({ page }) => {
  await signIn(page, "admin");
  const name = `Coloured ${Date.now()}`;
  await createList(page, name, "Checklist");
  await addItem(page, "Paint");
  await expect(page.getByRole("button", { name: "Paint", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "List options" }).click();
  await page.getByRole("menuitem", { name: "Colour" }).click();
  await page.getByRole("button", { name: "Yellow", exact: true }).click();
  const yellow = "rgb(255, 246, 191)";
  const items = page.getByRole("list").filter({ has: page.getByRole("button", { name: "Paint" }) });
  await expect(items.getByRole("listitem").first()).toHaveCSS("background-color", yellow);

  await visit(page, "/lists");
  await expect(page.getByRole("link", { name: new RegExp(name) })).toHaveCSS(
    "background-color",
    yellow,
  );

  // Back to no colour.
  await page.getByRole("link", { name: new RegExp(name) }).click();
  await page.getByRole("button", { name: "List options" }).click();
  await page.getByRole("menuitem", { name: "Colour" }).click();
  await expect(page.getByRole("button", { name: "Yellow", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "None", exact: true }).click();
  await expect(items.getByRole("listitem").first()).toHaveCSS(
    "background-color",
    "rgb(255, 255, 255)",
  );
});
