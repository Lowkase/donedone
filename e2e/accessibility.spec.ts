import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { addWithBar, signIn, visit, waitForSection } from "./support/accounts";

// WCAG 2.2 AA (docs/requirements.md). Every screen, plus the sheets and dialogs
// people use most, is checked with axe in both browsers.
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function expectAccessible(page: Page, screen: string) {
  // Let entrance animations finish so colours are measured at rest.
  await page.waitForTimeout(400);
  const { violations } = await new AxeBuilder({ page })
    .withTags(TAGS)
    // Base UI's invisible focus guards in dialogs get role="button" in Safari on
    // purpose, to keep VoiceOver inside the dialog; they aren't real controls.
    .exclude("[data-base-ui-focus-guard]")
    .analyze();
  const summary = violations.map(
    (v) =>
      `${v.id} (${v.impact}): ${v.help}\n${v.nodes
        .slice(0, 3)
        .map((n) => `    ${n.target.join(" ")} — ${n.failureSummary?.split("\n")[1]?.trim() ?? ""}`)
        .join("\n")}`,
  );
  expect.soft(summary, `Accessibility problems on ${screen}`).toEqual([]);
}

test("sign-in page", async ({ page }) => {
  await visit(page, "/sign-in");
  await expectAccessible(page, "sign-in");
});

test("home and settings", async ({ page }) => {
  await signIn(page, "admin");
  await expectAccessible(page, "home");
  await visit(page, "/settings");
  await expect(page.getByRole("heading", { name: "Members" })).toBeVisible();
  await expectAccessible(page, "settings");
});

test("lists", async ({ page }) => {
  await signIn(page, "admin");
  await visit(page, "/lists");
  await page.getByRole("button", { name: "New list" }).first().click();
  await expectAccessible(page, "new list sheet");
  await page.getByLabel("Name").fill(`A11y ${Date.now()}`);
  await page.getByRole("button", { name: "Create list" }).click();
  await addWithBar(page, "Milk");
  await addWithBar(page, "Stamps");
  await page.getByRole("checkbox", { name: "Tick Stamps" }).click();
  await expect(page.getByRole("heading", { name: "Ticked (1)" })).toBeVisible();
  await expectAccessible(page, "checklist");
  await page.getByRole("button", { name: "Milk", exact: true }).click();
  await expectAccessible(page, "item editor");
  await visit(page, "/lists");
  await expectAccessible(page, "lists");
});

test("shopping and quick add", async ({ page }) => {
  await signIn(page, "admin");
  await page.getByRole("main").getByRole("button", { name: "Add to shopping list" }).click();
  await expectAccessible(page, "quick add sheet");
  await visit(page, "/shopping");
  await addWithBar(page, "2 L milk");
  await expectAccessible(page, "shopping");
});

test("recipes", async ({ page }) => {
  await signIn(page, "admin");
  await visit(page, "/recipes/new");
  await expectAccessible(page, "new recipe");
  await page.getByLabel("Title").fill(`A11y soup ${Date.now()}`);
  await page.getByLabel("Servings").fill("4");
  await page.getByLabel("Ingredients").fill("2 cups stock\n1 onion, chopped");
  await page.getByLabel("Steps").fill("Simmer.");
  await page.getByRole("button", { name: "Save recipe" }).click();
  await waitForSection(page);
  await expectAccessible(page, "recipe");
  await visit(page, "/recipes");
  await expectAccessible(page, "recipes");
});

test("trash and the More menu", async ({ page, isMobile }) => {
  await signIn(page, "admin");
  await visit(page, "/lists");
  await page.getByRole("button", { name: "New list" }).first().click();
  const name = `A11y trash ${Date.now()}`;
  await page.getByLabel("Name").fill(name);
  await page.getByRole("button", { name: "Create list" }).click();
  await page.getByRole("button", { name: "List options" }).click();
  await page.getByRole("menuitem", { name: "Move to trash" }).click();
  await expect(page).toHaveURL(/\/lists$/);
  await visit(page, "/trash");
  await expect(page.getByRole("heading", { name: "Lists" })).toBeVisible();
  await expectAccessible(page, "trash");
  if (isMobile) {
    await page.getByRole("button", { name: "More" }).click();
    await expect(page.getByRole("navigation", { name: "More" })).toBeVisible();
    await expectAccessible(page, "More menu");
  }
});

test("feedback", async ({ page }) => {
  await signIn(page, "admin");
  await visit(page, "/feedback");
  await waitForSection(page);
  await page.getByLabel("Details").fill(`A11y feedback ${Date.now()}`);
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByRole("region", { name: /^New/ })).toBeVisible();
  await expectAccessible(page, "feedback");
});

test("meals", async ({ page }) => {
  await signIn(page, "admin");
  await visit(page, "/meals?week=2040-01-01");
  await waitForSection(page);
  await expectAccessible(page, "meals");
  await page
    .getByRole("button", { name: /^Plan dinner for / })
    .first()
    .click();
  await expectAccessible(page, "dinner sheet");
});

test("list colours keep text readable", async ({ page }) => {
  test.slow(); // eight colours, each checked on the list and the Lists page
  await signIn(page, "admin");
  await visit(page, "/lists");
  await page.getByRole("button", { name: "New list" }).first().click();
  const name = `A11y colours ${Date.now()}`;
  await page.getByLabel("Name").fill(name);
  await page.getByRole("button", { name: "Create list" }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  await addWithBar(page, "Open item");
  await addWithBar(page, "Ticked item");
  await page.getByRole("checkbox", { name: "Tick Ticked item" }).click();
  await expect(page.getByRole("heading", { name: "Ticked (1)" })).toBeVisible();
  const listUrl = page.url();

  for (const colour of ["Yellow", "Orange", "Pink", "Purple", "Blue", "Green", "Teal", "Grey"]) {
    await page.getByRole("button", { name: "List options" }).click();
    await page.getByRole("menuitem", { name: "Colour" }).click();
    await page.getByRole("button", { name: colour, exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Open item", exact: true })).toBeVisible();
    await expectAccessible(page, `a ${colour.toLowerCase()} list`);
    await visit(page, "/lists");
    await expect(page.getByRole("link", { name: new RegExp(name) })).toBeVisible();
    await expectAccessible(page, `Lists with a ${colour.toLowerCase()} list`);
    await page.goto(listUrl);
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  }
});
