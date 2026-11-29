import { z } from "zod";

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

const name = z.string().trim().min(1, "Enter a name").max(80, "Use 80 characters or fewer");

export const createListSchema = z.object({
  name,
  kind: z.enum(LIST_KINDS),
  visibility: z.enum(["private", "shared"]),
});

export const renameListSchema = z.object({ listId: z.uuid(), name });

export const itemFieldsSchema = z.object({
  name: z.string().trim().min(1, "Enter an item").max(200, "Use 200 characters or fewer"),
  amount: z
    .string()
    .trim()
    .max(40, "Use 40 characters or fewer")
    .transform((v) => v || null)
    .nullish(),
  note: z
    .string()
    .trim()
    .max(500, "Use 500 characters or fewer")
    .transform((v) => v || null)
    .nullish(),
  /** Shopping items only. Undefined leaves the tag unchanged; null clears it. */
  storeId: z.uuid().nullish(),
});

export const importSchema = z.object({
  listId: z.uuid(),
  removeIds: z.array(z.uuid()).max(500),
  updates: z.array(z.object({ id: z.uuid(), amount: z.string().max(40).nullable() })).max(500),
  additions: z
    .array(
      z.object({ name: z.string().trim().min(1).max(200), amount: z.string().max(40).nullable() }),
    )
    .max(500),
});
