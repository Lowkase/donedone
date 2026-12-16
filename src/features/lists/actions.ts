"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import type { ActionResult } from "@/lib/action-result";
import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { LIST_COLOR_IDS } from "./colors";
import {
  createListSchema,
  importSchema,
  itemFieldsSchema,
  renameListSchema,
  type Visibility,
} from "./schemas";

// Every action authorizes itself (getCurrentMember) and RLS has the final say:
// a write that RLS filters out changes zero rows, reported as NOT_ALLOWED.
const NOT_ALLOWED: ActionResult = { ok: false, message: "You don’t have permission to do that." };
const FAILED: ActionResult = { ok: false, message: "That didn’t save. Try again." };
const id = z.uuid();

function fail(error: { code?: string; message?: string } | null): ActionResult {
  if (!error) return FAILED;
  if (error.code === "42501" || /not_allowed|not_owner/.test(error.message ?? "")) {
    return NOT_ALLOWED;
  }
  return FAILED;
}

// Lists ----------------------------------------------------------------------

export async function createList(_: ActionResult, formData: FormData): Promise<ActionResult> {
  const member = await getCurrentMember();
  const parsed = createListSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lists")
    .insert({ ...parsed.data, household_id: member.householdId, owner_id: member.userId })
    .select("id")
    .single();
  if (error) return fail(error);
  redirect(`/lists/${data.id}`);
}

export async function renameList(_: ActionResult, formData: FormData): Promise<ActionResult> {
  await getCurrentMember();
  const parsed = renameListSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lists")
    .update({ name: parsed.data.name })
    .eq("id", parsed.data.listId)
    .select("id");
  if (error) return fail(error);
  if (!data.length) return NOT_ALLOWED;
  refresh();
  return { ok: true, message: "List renamed" };
}

/** Sets a list's sticky-note colour, or none (D79). Same rules as renaming. */
export async function setListColor(listId: string, color: string | null): Promise<ActionResult> {
  await getCurrentMember();
  const parsed = z
    .object({ listId: id, color: z.enum(LIST_COLOR_IDS).nullable() })
    .safeParse({ listId, color });
  if (!parsed.success) return NOT_ALLOWED;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lists")
    .update({ color: parsed.data.color })
    .eq("id", parsed.data.listId)
    .select("id");
  if (error) return fail(error);
  if (!data.length) return NOT_ALLOWED;
  refresh();
  return { ok: true };
}

export async function setListVisibility(listId: string, visibility: Visibility) {
  await getCurrentMember();
  if (!id.safeParse(listId).success || !["private", "shared"].includes(visibility)) {
    return NOT_ALLOWED;
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lists")
    .update({ visibility })
    .eq("id", listId)
    .select("id");
  if (error) return fail(error);
  if (!data.length) return NOT_ALLOWED;
  refresh();
  return {
    ok: true,
    message:
      visibility === "private" ? "Only you can see this list now" : "Shared with the household",
  };
}

async function setDeleted(listId: string, deleted: boolean): Promise<ActionResult> {
  await getCurrentMember();
  if (!id.safeParse(listId).success) return NOT_ALLOWED;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lists")
    .update({ deleted_at: deleted ? new Date().toISOString() : null })
    .eq("id", listId)
    .select("id");
  if (error) return fail(error);
  if (!data.length) return NOT_ALLOWED;
  refresh();
  return { ok: true, message: deleted ? "Moved to trash" : "List restored" };
}

export async function trashList(listId: string) {
  return setDeleted(listId, true);
}

export async function restoreList(listId: string) {
  return setDeleted(listId, false);
}

export async function deleteListForever(listId: string): Promise<ActionResult> {
  await getCurrentMember();
  if (!id.safeParse(listId).success) return NOT_ALLOWED;
  const supabase = await createClient();
  const { data, error } = await supabase.from("lists").delete().eq("id", listId).select("id");
  if (error) return fail(error);
  if (!data.length) return NOT_ALLOWED;
  refresh();
  return { ok: true, message: "Deleted forever" };
}

export async function setPinned(listId: string, pinned: boolean): Promise<ActionResult> {
  const member = await getCurrentMember();
  if (!id.safeParse(listId).success) return NOT_ALLOWED;
  const supabase = await createClient();
  const { error } = pinned
    ? await supabase
        .from("list_pins")
        .upsert(
          { user_id: member.userId, list_id: listId, position: Date.now() / 1000 },
          { onConflict: "user_id,list_id", ignoreDuplicates: true },
        )
    : await supabase.from("list_pins").delete().eq("user_id", member.userId).eq("list_id", listId);
  if (error) return fail(error);
  refresh();
  return { ok: true, message: pinned ? "Pinned to Home" : "Unpinned" };
}

// Items ----------------------------------------------------------------------

export async function addItem(
  listId: string,
  fields: { name: string; amount?: string | null; note?: string | null; storeId?: string | null },
): Promise<ActionResult> {
  const member = await getCurrentMember();
  const parsed = itemFieldsSchema.safeParse(fields);
  if (!id.safeParse(listId).success) return NOT_ALLOWED;
  if (!parsed.success) return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const supabase = await createClient();
  const { data: last } = await supabase
    .from("list_items")
    .select("position")
    .eq("list_id", listId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error } = await supabase.from("list_items").insert({
    list_id: listId,
    name: parsed.data.name,
    amount: parsed.data.amount ?? null,
    note: parsed.data.note ?? null,
    store_id: parsed.data.storeId ?? null,
    position: (last?.position ?? 0) + 1,
    created_by: member.userId,
  });
  if (error) return fail(error);
  refresh();
  return { ok: true };
}

export async function updateItem(
  itemId: string,
  fields: { name: string; amount?: string | null; note?: string | null; storeId?: string | null },
): Promise<ActionResult> {
  await getCurrentMember();
  const parsed = itemFieldsSchema.safeParse(fields);
  if (!id.safeParse(itemId).success) return NOT_ALLOWED;
  if (!parsed.success) return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("list_items")
    .update({
      name: parsed.data.name,
      amount: parsed.data.amount ?? null,
      note: parsed.data.note ?? null,
      ...(parsed.data.storeId !== undefined ? { store_id: parsed.data.storeId } : {}),
    })
    .eq("id", itemId)
    .select("id");
  if (error) return fail(error);
  if (!data.length) return NOT_ALLOWED;
  refresh();
  return { ok: true };
}

export async function setItemDone(itemId: string, done: boolean): Promise<ActionResult> {
  await getCurrentMember();
  if (!id.safeParse(itemId).success) return NOT_ALLOWED;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("list_items")
    .update({ done })
    .eq("id", itemId)
    .select("id");
  if (error) return fail(error);
  if (!data.length) return NOT_ALLOWED;
  refresh();
  return { ok: true };
}

export async function deleteItem(itemId: string): Promise<ActionResult> {
  await getCurrentMember();
  if (!id.safeParse(itemId).success) return NOT_ALLOWED;
  const supabase = await createClient();
  const { data, error } = await supabase.from("list_items").delete().eq("id", itemId).select("id");
  if (error) return fail(error);
  if (!data.length) return NOT_ALLOWED;
  refresh();
  return { ok: true };
}

export async function clearDoneItems(listId: string): Promise<ActionResult> {
  await getCurrentMember();
  if (!id.safeParse(listId).success) return NOT_ALLOWED;
  const supabase = await createClient();
  const { error } = await supabase
    .from("list_items")
    .delete()
    .eq("list_id", listId)
    .eq("done", true);
  if (error) return fail(error);
  refresh();
  return { ok: true, message: "Cleared ticked items" };
}

/** Remembers whether a pinned list shows all its items on Home (D78). */
export async function setPinExpanded(listId: string, expanded: boolean): Promise<ActionResult> {
  const member = await getCurrentMember();
  if (!id.safeParse(listId).success || typeof expanded !== "boolean") return NOT_ALLOWED;
  const supabase = await createClient();
  const { error } = await supabase
    .from("list_pins")
    .update({ expanded })
    .eq("user_id", member.userId)
    .eq("list_id", listId);
  if (error) return fail(error);
  return { ok: true };
}

/** Saves the order of the person's own pinned lists on Home. */
export async function reorderPins(orderedListIds: string[]): Promise<ActionResult> {
  const member = await getCurrentMember();
  if (!z.array(id).max(100).safeParse(orderedListIds).success) return NOT_ALLOWED;
  const supabase = await createClient();
  const results = await Promise.all(
    orderedListIds.map((listId, index) =>
      supabase
        .from("list_pins")
        .update({ position: index + 1 })
        .eq("user_id", member.userId)
        .eq("list_id", listId),
    ),
  );
  const error = results.find((r) => r.error)?.error ?? null;
  if (error) return fail(error);
  refresh();
  return { ok: true, message: "Order saved" };
}

export async function reorderItems(listId: string, orderedIds: string[]): Promise<ActionResult> {
  await getCurrentMember();
  if (!id.safeParse(listId).success || !z.array(id).max(500).safeParse(orderedIds).success) {
    return NOT_ALLOWED;
  }
  const supabase = await createClient();
  const results = await Promise.all(
    orderedIds.map((itemId, index) =>
      supabase
        .from("list_items")
        .update({ position: index + 1 })
        .eq("id", itemId)
        .eq("list_id", listId),
    ),
  );
  const error = results.find((r) => r.error)?.error ?? null;
  if (error) return fail(error);
  refresh();
  return { ok: true };
}

export async function applyImport(input: z.input<typeof importSchema>): Promise<ActionResult> {
  await getCurrentMember();
  const parsed = importSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "That list couldn’t be read. Try again." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("apply_list_import", {
    target_list: parsed.data.listId,
    remove_ids: parsed.data.removeIds,
    amount_updates: parsed.data.updates,
    additions: parsed.data.additions,
  });
  if (error) return fail(error);
  refresh();
  return { ok: true, message: "List updated" };
}
