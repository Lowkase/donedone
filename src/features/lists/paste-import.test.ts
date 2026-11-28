import { describe, expect, it } from "vitest";

import { diffImport, itemKey, parsePastedList } from "./paste-import";

describe("parsePastedList", () => {
  it("ignores bullets, numbering, checkboxes, headings and blank lines", () => {
    const text = `Freezer:\n\n- peas\n* chili\n1. pork tenderloin\n2) ice cream\n• perogies\n[ ] waffles\n**bagels**`;
    expect(parsePastedList(text).map((i) => i.name)).toEqual([
      "peas",
      "chili",
      "pork tenderloin",
      "ice cream",
      "perogies",
      "waffles",
      "bagels",
    ]);
  });

  it("reads amounts written first", () => {
    expect(
      parsePastedList("2 bags of peas\n3x chicken breasts\n1/2 bag corn\ntwo tubs soup"),
    ).toEqual([
      { name: "peas", amount: "2 bags" },
      { name: "chicken breasts", amount: "3x" },
      { name: "corn", amount: "1/2 bag" },
      { name: "soup", amount: "two tubs" },
    ]);
  });

  it("reads amounts written last", () => {
    expect(
      parsePastedList("peas (2 bags)\nchili - 3 containers\nwaffles: 1 box\nmuffins x6"),
    ).toEqual([
      { name: "peas", amount: "2 bags" },
      { name: "chili", amount: "3 containers" },
      { name: "waffles", amount: "1 box" },
      { name: "muffins", amount: "x6" },
    ]);
  });

  it("keeps names without amounts, including ones starting with a/an", () => {
    expect(parsePastedList("an apple pie\nleftover lasagna")).toEqual([
      { name: "an apple pie", amount: null },
      { name: "leftover lasagna", amount: null },
    ]);
  });
});

describe("itemKey", () => {
  it("ignores case, punctuation and simple plurals", () => {
    expect(itemKey("Chicken Breasts")).toBe(itemKey("chicken breast"));
    expect(itemKey("Berries")).toBe(itemKey("berry"));
    expect(itemKey("Pork-chops!")).toBe(itemKey("pork chop"));
    expect(itemKey("peas")).toBe(itemKey("pea"));
    expect(itemKey("bass")).toBe("bass");
  });
});

describe("diffImport", () => {
  const current = [
    { id: "1", name: "Peas", amount: "2 bags" },
    { id: "2", name: "Chili", amount: null },
    { id: "3", name: "Ice cream", amount: null },
  ];

  it("works out what was added, removed, updated and unchanged", () => {
    const diff = diffImport(current, [
      { name: "peas", amount: "1 bag" },
      { name: "ice cream", amount: null },
      { name: "perogies", amount: "1 box" },
    ]);
    expect(diff.added).toEqual([{ name: "perogies", amount: "1 box" }]);
    expect(diff.removed.map((i) => i.id)).toEqual(["2"]);
    expect(diff.updated).toEqual([{ item: current[0], amount: "1 bag" }]);
    expect(diff.unchanged.map((i) => i.id)).toEqual(["3"]);
  });

  it("treats repeated pasted items as one", () => {
    const diff = diffImport(
      [],
      [
        { name: "peas", amount: null },
        { name: "Peas", amount: null },
      ],
    );
    expect(diff.added).toHaveLength(1);
  });
});
