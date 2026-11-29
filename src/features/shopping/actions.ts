"use server";

import { z } from "zod";

import { addItem } from "@/features/lists/actions";
import type { ActionResult } from "@/lib/action-result";
import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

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
