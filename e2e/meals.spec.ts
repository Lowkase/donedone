import { expect, test, type Page } from "@playwright/test";

import { signIn, visit, waitForSection } from "./support/accounts";
import { localAdminClient, testAccountIds } from "./support/cleanup";

/** A Sunday far in the future, different for every test run, so plans never collide. */
function futureSunday() {
  const base = Date.UTC(2031, 0, 5); // a Sunday
  const weeks = Math.floor(Math.random() * 5000);
  return new Date(base + weeks * 7 * 86_400_000).toISOString().slice(0, 10);
}

async function createRecipe(page: Page, title: string, visibility: "Household" | "Only me") {
  await visit(page, "/recipes/new");
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Ingredients").fill("2 cups flour\n3 eggs\n1 tsp salt");
  await page.getByText(visibility, { exact: true }).click();
  await page.getByRole("button", { name: "Save recipe" }).click();
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
}

async function openWeek(page: Page, week: string) {
  await visit(page, `/meals?week=${week}`);
  await waitForSection(page);
}

test("plan a recipe for dinner and send its ingredients to the shopping list", async ({ page }) => {
  await signIn(page, "admin");
  const title = `Crepes ${Date.now()}`;
  await createRecipe(page, title, "Household");

  const week = futureSunday();
  await openWeek(page, week);
  await page
    .getByRole("button", { name: /^Plan dinner for / })
    .first()
    .click();
  await page.getByLabel("Pick a recipe").fill(title);
  await page.getByRole("button", { name: title, exact: true }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(
    page.getByRole("button", { name: new RegExp(`Change dinner for .*: ${title}`) }),
  ).toBeVisible();

  await page
    .getByRole("button", { name: `Add ingredients for ${title} to the shopping list` })
    .click();
  await page.getByRole("checkbox").nth(0).click(); // 2 cups flour
  await page.getByRole("checkbox").nth(1).click(); // 3 eggs
  await page.getByRole("button", { name: "Add 2 items to the shopping list" }).click();
  await expect(page.getByText("Added 2 items to the shopping list")).toBeVisible();

  // The plan survives a reload, and the shopping list has the amounts.
  await openWeek(page, week);
  await expect(
    page.getByRole("button", { name: new RegExp(`Change dinner for .*: ${title}`) }),
  ).toBeVisible();
  await visit(page, "/shopping");
  await expect(
    page.getByRole("button", { name: "flour 2 cups", exact: true }).first(),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "eggs 3", exact: true }).first()).toBeVisible();
});

test("plan something other than a recipe, then clear it", async ({ page }) => {
  await signIn(page, "admin");
  const week = futureSunday();
  await openWeek(page, week);
  await page
    .getByRole("button", { name: /^Plan dinner for / })
    .nth(2)
    .click();
  await page.getByRole("button", { name: "Takeout" }).click();
  await page.getByLabel("Note").fill("Thai place");
  await page.getByRole("button", { name: "Save" }).click();
  const planned = page.getByRole("button", { name: /Change dinner for .*: Takeout/ });
  await expect(planned).toBeVisible();
  await expect(page.getByText("Thai place")).toBeVisible();

  await planned.click();
  await page.getByRole("button", { name: "Clear" }).click();
  await expect(planned).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Plan dinner for / })).toHaveCount(7);

  await page.getByRole("link", { name: "Next week" }).click();
  await waitForSection(page);
  await expect(page.getByRole("link", { name: "Back to this week" })).toBeVisible();
});

test("private recipes can't be planned", async ({ page }) => {
  await signIn(page, "admin");
  const title = `Secret pie ${Date.now()}`;
  await createRecipe(page, title, "Only me");
  await openWeek(page, futureSunday());
  await page
    .getByRole("button", { name: /^Plan dinner for / })
    .first()
    .click();
  await page.getByLabel("Pick a recipe").fill(title);
  await expect(page.getByText("No matching recipes.")).toBeVisible();
});

test("an admin chooses which day the meal plan week starts on", async ({ page }) => {
  // This changes the shared test household, so it always puts Sunday back.
  const admin = localAdminClient();
  const resetToSunday = async () => {
    const ids = await testAccountIds(admin);
    const { data } = await admin
      .from("household_members")
      .select("household_id")
      .in("user_id", ids);
    const households = [...new Set((data ?? []).map((m) => m.household_id as string))];
    await admin.from("households").update({ week_starts_on: 0 }).in("id", households);
  };

  try {
    await signIn(page, "admin");
    await visit(page, "/settings");
    const weekStart = page.getByLabel("Meal plan week starts on");
    await weekStart.selectOption({ label: "Monday" });
    await page.locator("form", { has: weekStart }).getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Week start saved")).toBeVisible();

    // 2031-01-05 is a Sunday; its week now runs Monday Dec 30 to Sunday Jan 5.
    await openWeek(page, "2031-01-05");
    const days = page.getByRole("button", { name: /^(Plan|Change) dinner for / });
    await expect(days.first()).toHaveAccessibleName(/Monday, December 30/);
    await expect(days.last()).toHaveAccessibleName(/Sunday, January 5/);
  } finally {
    await resetToSunday();
  }
});
