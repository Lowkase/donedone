// List kinds and defaults, free of Zod so client components can import them.

/** Kinds people create from the Lists page. The shopping list exists once per household. */
export const LIST_KINDS = ["checklist", "inventory"] as const;
export type CreatableListKind = (typeof LIST_KINDS)[number];
export type ListKind = CreatableListKind | "shopping";
export type Visibility = "private" | "shared";

/** New lists start private if they're checklists, shared if inventories (D12). */
export const DEFAULT_VISIBILITY: Record<CreatableListKind, Visibility> = {
  checklist: "private",
  inventory: "shared",
};
