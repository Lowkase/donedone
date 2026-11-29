import { deflateSync } from "node:zlib";

import { expect, test, type Page } from "@playwright/test";

import { signIn, visit, waitForSection } from "./support/accounts";

// A real 8×8 PNG, built here so it decodes in every browser.
function makePng(size = 8): Buffer {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc32 = (buf: Buffer) => {
    let c = 0xffffffff;
    for (const byte of buf) c = crcTable[(c ^ byte) & 0xff]! ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, crc]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 2, 0, 0, 0], 8); // 8-bit RGB
  const rows = Buffer.concat(
    Array.from({ length: size }, () =>
      Buffer.from([0, ...Array(size).fill([230, 160, 60]).flat()]),
    ),
  );
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
const PNG = makePng();

async function createRecipe(
  page: Page,
  title: string,
  visibility: "Household" | "Only me" = "Household",
) {
  await visit(page, "/recipes/new");
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Servings").fill("4");
  await page
    .getByLabel("Ingredients")
    .fill("2 cups flour\n1 tsp salt\n\nFor the glaze:\n1/2 cup icing sugar");
  await page.getByLabel("Steps").fill("Mix everything.\nBake until golden.");
  await page.getByLabel("Tags").fill("Baking, test");
  await page.getByText(visibility, { exact: true }).click();
  await page.getByRole("button", { name: "Save recipe" }).click();
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await waitForSection(page);
}

test("write a recipe, scale it and rate it", async ({ page }) => {
  await signIn(page, "admin");
  const title = `Scones ${Date.now()}`;
  await createRecipe(page, title);

  await expect(page.locator("article").getByText("To try")).toBeVisible();
  await expect(page.locator("article").getByText("2 cups flour", { exact: true })).toBeVisible();
  await expect(page.locator("article").getByText("For the glaze", { exact: true })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "Bake until golden." })).toBeVisible();

  await page.getByRole("button", { name: "More servings" }).click();
  await page.getByRole("button", { name: "More servings" }).click();
  await page.getByRole("button", { name: "More servings" }).click();
  await page.getByRole("button", { name: "More servings" }).click();
  await expect(page.locator("article").getByText("8 servings", { exact: true })).toBeVisible();
  await expect(page.locator("article").getByText("4 cups flour", { exact: true })).toBeVisible();
  await expect(
    page.locator("article").getByText("1 cup icing sugar", { exact: true }),
  ).toBeVisible();

  const saved = page.waitForResponse((r) => r.request().method() === "POST");
  await page.getByRole("radio", { name: "5 stars" }).click();
  await saved;
  await expect(page.getByRole("radio", { name: "5 stars" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await page.reload();
  await waitForSection(page);
  await expect(page.locator("article").getByText("alex:")).toBeVisible();
  await expect(page.locator("article").getByText("To try")).toHaveCount(0);

  // Search finds it by ingredient.
  await visit(page, "/recipes");
  await page.getByLabel("Search recipes").fill("icing sugar");
  await expect(page.getByRole("link", { name: new RegExp(title) })).toBeVisible();
});

test("a private recipe is invisible to other members", async ({ browser }) => {
  const admin = await browser.newPage();
  await signIn(admin, "admin");
  const title = `Secret stew ${Date.now()}`;
  await createRecipe(admin, title, "Only me");
  const url = admin.url();

  const member = await browser.newPage();
  await signIn(member, "member");
  await visit(member, "/recipes");
  await expect(member.getByRole("heading", { level: 1, name: "Recipes" })).toBeVisible();
  await expect(member.getByText(title)).toHaveCount(0);
  await visit(member, url);
  await expect(member.getByRole("heading", { name: "That page isn’t here" })).toBeVisible();
});

test("edit, add a photo, trash and restore", async ({ page }) => {
  await signIn(page, "admin");
  const title = `Muffins ${Date.now()}`;
  await createRecipe(page, title);

  await page
    .locator('input[type="file"]')
    .setInputFiles({ name: "muffins.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByText("Photo saved")).toBeVisible();
  await expect(page.locator("article img")).toHaveAttribute("src", /recipe-photos/);

  await page.getByRole("button", { name: "Recipe options" }).click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  await expect(page.getByLabel("Title")).toHaveValue(title);
  await page.getByLabel("Title").fill(`${title} (edited)`);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { level: 1, name: `${title} (edited)` })).toBeVisible();
  await waitForSection(page);

  await page.getByRole("button", { name: "Recipe options" }).click();
  await page.getByRole("menuitem", { name: "Move to trash" }).click();
  await expect(page).toHaveURL(/\/recipes$/);
  await visit(page, "/recipes/trash");
  await page
    .getByRole("listitem")
    .filter({ hasText: title })
    .getByRole("button", { name: "Restore" })
    .click();
  await expect(page.getByText("Recipe restored")).toBeVisible();
});
