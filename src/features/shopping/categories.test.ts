import { describe, expect, it } from "vitest";

import { CATEGORIES, categoryFor, guessCategory } from "./categories";

describe("guessCategory", () => {
  it.each([
    ["bananas", "produce"],
    ["Red peppers", "produce"],
    ["green beans", "produce"],
    ["Asparagus", "produce"],
    ["sourdough bread", "bakery"],
    ["hot dog buns", "bakery"],
    ["hummus", "deli"],
    ["ground beef", "meat"],
    ["Chicken thighs", "meat"],
    ["salmon fillets", "meat"],
    ["2% milk", "dairy"],
    ["eggs", "dairy"],
    ["sour cream", "dairy"],
    ["strawberry yogurt", "dairy"],
    ["chicken broth", "pantry"],
    ["peanut butter", "pantry"],
    ["black pepper", "pantry"],
    ["chocolate chips", "pantry"],
    ["canned tuna", "pantry"],
    ["potato chips", "snacks"],
    ["apple juice", "snacks"],
    ["sparkling water", "snacks"],
    ["ice cream", "frozen"],
    ["frozen peas", "frozen"],
    ["Frozen blueberries", "frozen"],
    ["paper towels", "household"],
    ["dish soap", "household"],
    ["toothpaste", "personal"],
    ["hand soap", "personal"],
    ["light bulbs", "household"],
    ["cat litter", "other"],
    ["birthday card", "other"],
  ])("%s → %s", (name, expected) => {
    expect(guessCategory(name)).toBe(expected);
  });
});

describe("categoryFor", () => {
  it("prefers what the household chose, matched by item key", () => {
    expect(categoryFor("Chips", { chip: "pantry" })).toBe("pantry");
    expect(categoryFor("chip", { chip: "pantry" })).toBe("pantry");
  });

  it("falls back to the guess", () => {
    expect(categoryFor("bananas", {})).toBe("produce");
  });
});

it("lists categories in store-walk order with Other last", () => {
  expect(CATEGORIES.map((c) => c.id)).toEqual([
    "produce",
    "bakery",
    "deli",
    "meat",
    "dairy",
    "pantry",
    "snacks",
    "frozen",
    "household",
    "personal",
    "other",
  ]);
});
