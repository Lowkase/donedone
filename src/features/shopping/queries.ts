import "server-only";

import { toItem, type ListItem } from "@/features/lists/queries";
import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type Store = { id: string; name: string };

export type Shopping = { listId: string; items: ListItem[]; stores: Store[] };

/** The household shopping list (created on first use), its items and stores. */
export async function getShopping(): Promise<Shopping> {
  const member = await getCurrentMember();
  const supabase = await createClient();
  const { data: listId, error } = await supabase.rpc("get_shopping_list");
  if (error || !listId) throw error ?? new Error("No shopping list");

  const [items, stores] = await Promise.all([
    supabase
      .from("list_items")
      .select("id, name, amount, note, done, position, store_id")
      .eq("list_id", listId)
      .order("position"),
    supabase.from("stores").select("id, name").eq("household_id", member.householdId).order("name"),
  ]);
  if (items.error) throw items.error;
  if (stores.error) throw stores.error;
  return { listId, items: items.data.map(toItem), stores: stores.data };
}

/** Open items for Home. */
export async function getShoppingSummary() {
  const { items } = await getShopping();
  const open = items.filter((i) => !i.done);
  return { open: open.length, preview: open.slice(0, 4).map((i) => i.name) };
}
