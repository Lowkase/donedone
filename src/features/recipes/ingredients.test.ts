import { describe, expect, it } from "vitest";

import {
  displayIngredient,
  ingredientAmount,
  formatQuantity,
  ingredientsToLines,
  parseIngredient,
  parseIngredientLines,
  parseNumber,
} from "./ingredients";

describe("parseNumber", () => {
  it.each([
    ["2", 2],
    ["1 1/2", 1.5],
    ["3/4", 0.75],
    ["½", 0.5],
    ["1½", 1.5],
    ["2.5", 2.5],
    ["2,5", 2.5],
  ])("%s → %d", (text, value) => expect(parseNumber(text)).toBeCloseTo(value));
});

describe("parseIngredient", () => {
  it("reads quantity, unit, name and note", () => {
    expect(parseIngredient("2 cups all-purpose flour, sifted")).toMatchObject({
      quantity: 2,
      unit: "cup",
      name: "all-purpose flour",
      note: "sifted",
    });
    expect(parseIngredient("1 1/2 tbsp. olive oil")).toMatchObject({
      quantity: 1.5,
      unit: "tbsp",
      name: "olive oil",
    });
    expect(parseIngredient("500g ground beef")).toMatchObject({
      quantity: 500,
      unit: "g",
      name: "ground beef",
    });
    expect(parseIngredient("1 T butter")).toMatchObject({ unit: "tbsp" });
    expect(parseIngredient("1 t salt")).toMatchObject({ unit: "tsp" });
    expect(parseIngredient("3 cloves garlic (minced)")).toMatchObject({
      quantity: 3,
      unit: "clove",
      name: "garlic",
      note: "minced",
    });
  });

  it("moves a metric conversion after the amount into the note", () => {
    expect(parseIngredient("2 cups (500 ml) peeled and diced potatoes")).toMatchObject({
      quantity: 2,
      unit: "cup",
      name: "peeled and diced potatoes",
      note: "500 ml",
    });
  });

  it("keeps lines without amounts as names", () => {
    expect(parseIngredient("Salt and pepper to taste")).toMatchObject({
      quantity: null,
      unit: null,
      name: "Salt and pepper to taste",
    });
  });

  it("uses the lower end of a range and keeps the original text", () => {
    expect(parseIngredient("2-3 carrots")).toMatchObject({
      quantity: 2,
      name: "carrots",
      original_text: "2-3 carrots",
    });
  });

  it("doesn't treat a word as a unit without a quantity", () => {
    expect(parseIngredient("Can of tomatoes").unit).toBeNull();
  });
});

describe("parseIngredientLines", () => {
  it("groups ingredients under section headings", () => {
    const items = parseIngredientLines("For the sauce:\n1 can tomatoes\n\nTopping:\n1 cup cheese");
    expect(items.map((i) => [i.section, i.name])).toEqual([
      ["For the sauce", "tomatoes"],
      ["Topping", "cheese"],
    ]);
    expect(ingredientsToLines(items)).toBe(
      "For the sauce:\n1 can tomatoes\n\nTopping:\n1 cup cheese",
    );
  });
});

describe("ingredientAmount", () => {
  it("gives the amount on its own, for shopping items", () => {
    expect(ingredientAmount(parseIngredient("2 cups flour"))).toBe("2 cups");
    expect(ingredientAmount(parseIngredient("3 eggs"))).toBe("3");
    expect(ingredientAmount(parseIngredient("Salt to taste"))).toBeNull();
  });
});

describe("scaling", () => {
  it("formats quantities as kitchen fractions", () => {
    expect(formatQuantity(1.5)).toBe("1½");
    expect(formatQuantity(0.333)).toBe("⅓");
    expect(formatQuantity(2)).toBe("2");
    expect(formatQuantity(2.3)).toBe("2.3");
  });

  it("scales parsed amounts and leaves the rest as written", () => {
    const flour = parseIngredient("1 1/2 cups flour, sifted");
    expect(displayIngredient(flour, 1)).toBe("1 1/2 cups flour, sifted");
    expect(displayIngredient(flour, 2)).toBe("3 cups flour, sifted");
    expect(displayIngredient(parseIngredient("1 pinch salt"), 2)).toBe("2 pinches salt");
    expect(displayIngredient(parseIngredient("1 tbsp oil"), 3)).toBe("3 tbsp oil");
    expect(displayIngredient(parseIngredient("Salt to taste"), 2)).toBe("Salt to taste");
  });
});
