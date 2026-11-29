import { describe, expect, it } from "vitest";

import { extractRecipe, parseDuration } from "./recipe-import";

const page = (jsonLd: unknown) =>
  `<html><head><script type="application/ld+json">${JSON.stringify(jsonLd)}</script></head><body></body></html>`;

describe("parseDuration", () => {
  it.each([
    ["PT30M", 30],
    ["PT1H15M", 75],
    ["P0DT2H", 120],
    ["PT90S", 2],
    ["nonsense", null],
  ])("%s → %s", (iso, minutes) => expect(parseDuration(iso)).toBe(minutes));
});

describe("extractRecipe", () => {
  it("reads a recipe inside @graph with sections of steps", () => {
    const html = page({
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "WebPage", name: "Not this" },
        {
          "@type": ["Recipe"],
          name: "Butter Chicken &amp; Rice",
          description: "<p>Creamy and mild.</p>",
          recipeYield: ["4", "4 servings"],
          prepTime: "PT15M",
          cookTime: "PT40M",
          recipeIngredient: ["1 lb chicken", " 2 tbsp butter "],
          recipeInstructions: [
            {
              "@type": "HowToSection",
              name: "Prep",
              itemListElement: [{ "@type": "HowToStep", text: "Cut the chicken." }],
            },
            { "@type": "HowToStep", text: "Cook it." },
          ],
          recipeCategory: "Dinner, Main course",
          keywords: "indian, curry, Dinner",
        },
      ],
    });
    expect(extractRecipe(html, "https://example.com/r")).toEqual({
      title: "Butter Chicken & Rice",
      description: "Creamy and mild.",
      servings: 4,
      prepMinutes: 15,
      cookMinutes: 40,
      ingredients: ["1 lb chicken", "2 tbsp butter"],
      steps: ["Cut the chicken.", "Cook it."],
      tags: ["dinner", "main course", "indian", "curry"],
      sourceUrl: "https://example.com/r",
    });
  });

  it("handles steps given as one block of text and yields as text", () => {
    const html = page({
      "@type": "Recipe",
      name: "Pancakes",
      recipeYield: "Makes 12 pancakes",
      recipeInstructions: "Mix.\nFry.",
      recipeIngredient: ["2 eggs"],
    });
    expect(extractRecipe(html, "https://example.com")).toMatchObject({
      servings: 12,
      steps: ["Mix.", "Fry."],
    });
  });

  it("returns null when the page has no recipe data", () => {
    expect(extractRecipe("<html><body>Hello</body></html>", "https://example.com")).toBeNull();
    expect(
      extractRecipe(page({ "@type": "Article", name: "News" }), "https://example.com"),
    ).toBeNull();
  });

  it("skips malformed JSON-LD blocks", () => {
    const html =
      '<script type="application/ld+json">{oops</script>' +
      page({ "@type": "Recipe", name: "Soup" });
    expect(extractRecipe(html, "https://example.com")?.title).toBe("Soup");
  });
});
