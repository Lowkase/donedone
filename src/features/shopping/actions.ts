"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { addItem } from "@/features/lists/actions";
import { itemKey } from "@/features/lists/paste-import";
import type { ActionResult } from "@/lib/action-result";
import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { CATEGORY_IDS } from "./categories";
import type { Store } from "./queries";

const storeName = z
  .string()
  .trim()
  .min(1, "Enter a store name")
  .max(40, "Use 40 characters or fewer");

/** Adds an item to the household shopping list from anywhere in the app. */
export async function addToShoppingList(fields: {
  name: string;
  amount?: string | null;
  storeId?: string | null;
}): Promise<ActionResult> {
  await getCurrentMember();
  const supabase = await createClient();
  const { data: listId, error } = await supabase.rpc("get_shopping_list");
  if (error || !listId) return { ok: false, message: "That didn’t save. Try again." };
  const result = await addItem(listId, { ...fields, note: null });
  if (!result.ok) return result;
  return { ok: true, message: `Added ${fields.name.trim()} to the shopping list` };
}

export async function listStores(): Promise<Store[]> {
  const member = await getCurrentMember();
  const supabase = await createClient();
  const { data } = await supabase
    .from("stores")
    .select("id, name")
    .eq("household_id", member.householdId)
    .order("name");
  return data ?? [];
}

/** Creates a store tag, or returns the existing one with the same name. */
export async function createStore(
  name: string,
): Promise<{ ok: true; store: Store } | { ok: false; message: string }> {
  const member = await getCurrentMember();
  const parsed = storeName.safeParse(name);
  if (!parsed.success)
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Enter a name" };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("stores")
    .insert({ household_id: member.householdId, name: parsed.data })
    .select("id, name")
    .single();
  // No refresh here: the store is created from inside an open editor, and a
  // refresh would reset it. The editor adds the store to its own options and
  // the item save that follows refreshes the page.
  if (data) return { ok: true, store: data };
  if (error?.code === "23505") {
    const existing = (await listStores()).find(
      (s) => s.name.toLowerCase() === parsed.data.toLowerCase(),
    );
    if (existing) return { ok: true, store: existing };
  }
  return { ok: false, message: "That store didn’t save. Try again." };
}

const categoryInput = z.object({
  name: z.string().trim().min(1).max(200),
  category: z.enum(CATEGORY_IDS),
});

/**
 * Moves an item to another category and remembers the choice for the
 * household, so the same item lands there next time (D72).
 */
export async function setShoppingCategory(name: string, category: string): Promise<ActionResult> {
  const member = await getCurrentMember();
  const parsed = categoryInput.safeParse({ name, category });
  if (!parsed.success) return { ok: false, message: "Choose a category." };
  const key = itemKey(parsed.data.name);
  if (!key) return { ok: false, message: "Choose a category." };

  const supabase = await createClient();
  // Update first, then insert: column grants don't allow upserting the key.
  const { data: updated, error } = await supabase
    .from("shopping_categories")
    .update({ category: parsed.data.category, updated_at: new Date().toISOString() })
    .eq("household_id", member.householdId)
    .eq("item_key", key)
    .select("item_key");
  if (error) return { ok: false, message: "That didn’t save. Try again." };
  if (!updated.length) {
    const { error: insertError } = await supabase.from("shopping_categories").insert({
      household_id: member.householdId,
      item_key: key,
      category: parsed.data.category,
    });
    if (insertError) return { ok: false, message: "That didn’t save. Try again." };
  }
  refresh();
  return { ok: true };
}
