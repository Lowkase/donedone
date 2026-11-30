import { expect, test } from "@playwright/test";

import { signIn, visit } from "./support/accounts";

// The Content Security Policy must not block anything the app itself uses.
test("no content security policy violations while using the app", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (m) => {
    if (/Content Security Policy|Refused to/i.test(m.text())) violations.push(m.text());
  });
  await signIn(page, "admin");
  for (const path of [
    "/",
    "/shopping",
    "/lists",
    "/recipes",
    "/recipes/new",
    "/meals",
    "/settings",
  ]) {
    await visit(page, path);
  }
  expect(violations).toEqual([]);
});
