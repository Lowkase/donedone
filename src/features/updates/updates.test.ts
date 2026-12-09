import { describe, expect, it } from "vitest";

import { UPDATES, unseenUpdates, type Update } from "./updates";

const notes: Update[] = [
  { id: "2026-12-20", title: "Newer", items: ["b"] },
  { id: "2026-12-09", title: "Older", items: ["a"] },
];

describe("unseenUpdates", () => {
  it("shows everything newer than the last one seen", () => {
    expect(unseenUpdates(notes, "2026-12-09", "2026-11-28").map((u) => u.id)).toEqual([
      "2026-12-20",
    ]);
    expect(unseenUpdates(notes, "2026-12-20", "2026-11-28")).toEqual([]);
  });

  it("shows all of them to someone who has never dismissed one", () => {
    expect(unseenUpdates(notes, null, "2026-11-28")).toHaveLength(2);
  });

  it("skips notes from before someone joined", () => {
    expect(unseenUpdates(notes, null, "2026-12-15").map((u) => u.id)).toEqual(["2026-12-20"]);
  });
});

it("keeps notes newest first with unique, date-based ids", () => {
  const ids = UPDATES.map((u) => u.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect([...ids].sort().reverse()).toEqual(ids);
  for (const id of ids) expect(id).toMatch(/^\d{4}-\d{2}-\d{2}[a-z]?$/);
});
