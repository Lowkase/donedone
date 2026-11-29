import { expect, test } from "@playwright/test";

import { addWithBar, signIn, visit } from "./support/accounts";

test("going offline shows a banner and failed saves explain why", async ({ page, context }) => {
  await signIn(page, "admin");
  await visit(page, "/shopping");
  const name = `tea ${Date.now()}`;
  await addWithBar(page, name);
  const tick = page.getByRole("checkbox", { name: `Tick ${name}` });
  await expect(tick).toBeEnabled();

  await context.setOffline(true);
  await expect(page.getByRole("status").filter({ hasText: "You’re offline" })).toBeVisible();
  await tick.click();
  await expect(
    page.getByText("Couldn’t reach DoneDone. Check your connection and try again."),
  ).toBeVisible();
  // The tick is undone, and the page stays usable (no error page).
  await expect(page.getByRole("checkbox", { name: `Tick ${name}` })).toBeVisible();

  await context.setOffline(false);
  await expect(page.getByText("You’re offline")).toHaveCount(0);
  // Browsers can take a moment to reconnect; like a person, tap again if the first try fails.
  await expect(async () => {
    const box = page.getByRole("checkbox", { name: `Tick ${name}` });
    if (await box.isVisible()) await box.click();
    await expect(page.getByRole("checkbox", { name: `Untick ${name}` })).toBeVisible({
      timeout: 3000,
    });
  }).toPass({ timeout: 20_000 });
});
