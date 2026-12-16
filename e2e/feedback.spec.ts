import { expect, test } from "@playwright/test";

import { signIn, visit, waitForSection } from "./support/accounts";
import { localAdminClient, testAccountIds } from "./support/cleanup";

test("feedback: a member sends it, everyone sees it, an admin plans it", async ({ browser }) => {
  const samPage = await browser.newPage();
  const alexPage = await browser.newPage();
  await signIn(samPage, "member");
  await signIn(alexPage, "admin");
  const idea = `Search recipes by ingredient ${Date.now()}`;

  await visit(samPage, "/feedback");
  await waitForSection(samPage);
  await samPage.getByLabel("What kind?").selectOption({ label: "Idea or request" });
  await samPage.getByLabel("Details").fill(idea);
  await samPage.getByRole("button", { name: "Send", exact: true }).click();
  const samNew = samPage.getByRole("region", { name: /^New/ });
  await expect(samNew.getByText(idea)).toBeVisible();
  // Members can't change the status.
  await expect(samPage.getByLabel(`Status for “${idea.slice(0, 40)}”`)).toHaveCount(0);

  await visit(alexPage, "/feedback");
  await waitForSection(alexPage);
  await alexPage.getByLabel(`Status for “${idea.slice(0, 40)}”`).selectOption({ label: "Planned" });
  await expect(alexPage.getByRole("region", { name: /^Planned/ }).getByText(idea)).toBeVisible();

  await samPage.reload();
  await expect(samPage.getByRole("region", { name: /^Planned/ }).getByText(idea)).toBeVisible();

  samPage.once("dialog", (d) => d.accept());
  await samPage.getByRole("button", { name: `Delete “${idea.slice(0, 40)}”` }).click();
  await expect(samPage.getByText(idea)).toHaveCount(0);
});

test("what's new shows once per person", async ({ page }) => {
  const admin = localAdminClient();
  const ids = await testAccountIds(admin);
  const setLastSeen = (value: string | null) =>
    admin.from("profiles").update({ last_seen_update: value }).in("id", ids);

  try {
    // People only get notes written after they joined, and CI creates the
    // test accounts fresh on every run: backdate them so every note applies.
    await admin.from("profiles").update({ created_at: "2026-01-01T00:00:00Z" }).in("id", ids);
    await setLastSeen(null);
    await signIn(page, "admin");
    await visit(page, "/");
    const dialog = page.getByRole("dialog", { name: "What’s new in DoneDone" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Got it" }).click();
    await expect(dialog).toHaveCount(0);

    // Dismissing is remembered, on any device.
    await expect
      .poll(async () => {
        const { data } = await admin
          .from("profiles")
          .select("last_seen_update")
          .in("id", ids)
          .not("last_seen_update", "is", null);
        return data?.length ?? 0;
      })
      .toBeGreaterThan(0);
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(dialog).toHaveCount(0);
  } finally {
    await setLastSeen("9999-12-31");
  }
});
