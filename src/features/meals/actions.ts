"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { ingredientAmount } from "@/features/recipes/ingredients";
import type { ActionResult } from "@/lib/action-result";
import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { isIsoDate } from "./week";

const NOT_ALLOWED: ActionResult = { ok: false, message: "You don’t have permission to do that." };
const FAILED: ActionResult = { ok: false, message: "That didn’t save. Try again." };

const date = z.string().refine(isIsoDate, "Invalid date");
const dinnerSchema = z
  .object({
    recipeId: z.uuid().nullish(),
    title: z.string().trim().max(150).nullish(),
    note: z
      .string()
      .trim()
      .max(300, "Use 300 characters or fewer")
      .transform((v) => v || null)
      .nullish(),
  })
  .refine((d) => d.recipeId || d.title, "Choose a recipe or type a dinner");

/** Plans (or replaces) the dinner for a day: a shared recipe, or free text. */
export async function setDinner(
  day: string,
  input: { recipeId?: string | null; title?: string | null; note?: string | null },
): Promise<ActionResult> {
  const member = await getCurrentMember();
  const parsedDate = date.safeParse(day);
  const parsed = dinnerSchema.safeParse(input);
  if (!parsedDate.success || !parsed.success) {
    return {
      ok: false,
      message: parsed.success ? FAILED.message : parsed.error.issues[0]?.message,
    };
  }

  const supabase = await createClient();
  let title = parsed.data.title?.trim() || null;
  if (parsed.data.recipeId) {
    const { data: recipe } = await supabase
      .from("recipes")
      .select("title")
      .eq("id", parsed.data.recipeId)
      .eq("visibility", "shared")
      .is("deleted_at", null)
      .maybeSingle();
    if (!recipe) return { ok: false, message: "Only shared recipes can go on the plan." };
    title = recipe.title;
  }
  if (!title) return FAILED;

  const fields = { recipe_id: parsed.data.recipeId ?? null, title, note: parsed.data.note ?? null };
  // Update the day's dinner if there is one; otherwise plan it.
  const updated = await supabase
    .from("meal_plan_entries")
    .update(fields)
    .eq("household_id", member.householdId)
    .eq("date", parsedDate.data)
    .select("id");
  if (updated.error)
    return updated.error.message.includes("recipe_not_shared") ? NOT_ALLOWED : FAILED;
  if (!updated.data.length) {
    const { error } = await supabase.from("meal_plan_entries").insert({
      ...fields,
      household_id: member.householdId,
      date: parsedDate.data,
      created_by: member.userId,
    });
    if (error) return error.code === "42501" ? NOT_ALLOWED : FAILED;
  }
  refresh();
  return { ok: true };
}

export async function clearDinner(day: string): Promise<ActionResult> {
  const member = await getCurrentMember();
  if (!date.safeParse(day).success) return FAILED;
  const supabase = await createClient();
  const { error } = await supabase
    .from("meal_plan_entries")
    .delete()
    .eq("household_id", member.householdId)
    .eq("date", day);
  if (error) return FAILED;
  refresh();
  return { ok: true, message: "Dinner cleared" };
}

/**
 * Adds the ingredients someone ticked to the shopping list (D30), scaled to
 * the servings they chose.
 */
export async function addIngredientsToShopping(
  recipeId: string,
  ingredientIds: string[],
  factor = 1,
): Promise<ActionResult> {
  const member = await getCurrentMember();
  const ok = z
    .object({
      recipeId: z.uuid(),
      ids: z.array(z.uuid()).min(1).max(100),
      factor: z.number().min(0.05).max(50),
    })
    .safeParse({ recipeId, ids: ingredientIds, factor });
  if (!ok.success) return { ok: false, message: "Tick at least one ingredient." };

  const supabase = await createClient();
  const [{ data: ingredients }, { data: listId }] = await Promise.all([
    supabase
      .from("recipe_ingredients")
      .select("id, name, quantity, unit")
      .eq("recipe_id", recipeId)
      .in("id", ingredientIds),
    supabase.rpc("get_shopping_list"),
  ]);
  if (!ingredients?.length || !listId) return FAILED;

  const { data: last } = await supabase
    .from("list_items")
    .select("position")
    .eq("list_id", listId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const start = (last?.position ?? 0) + 1;
  const order = new Map(ingredientIds.map((id, i) => [id, i]));
  const rows = [...ingredients]
    .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
    .map((i, index) => ({
      list_id: listId,
      name: i.name.slice(0, 200),
      amount: ingredientAmount(i, factor)?.slice(0, 40) ?? null,
      position: start + index,
      created_by: member.userId,
    }));
  const { error } = await supabase.from("list_items").insert(rows);
  if (error) return FAILED;
  refresh();
  return {
    ok: true,
    message:
      rows.length === 1
        ? "Added 1 item to the shopping list"
        : `Added ${rows.length} items to the shopping list`,
  };
}
