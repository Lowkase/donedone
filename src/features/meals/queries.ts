import "server-only";

import type { RecipeIngredient } from "@/features/recipes/queries";
import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { addDays, weekDays } from "./week";

export type Dinner = {
  date: string;
  title: string;
  note: string | null;
  /** Set while the linked recipe is still shared and visible. */
  recipe: { id: string; servings: number | null; ingredients: RecipeIngredient[] } | null;
};

export type Day = { date: string; dinner: Dinner | null };

export async function getWeek(start: string): Promise<Day[]> {
  const member = await getCurrentMember();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("meal_plan_entries")
    .select(
      "date, title, note, recipe:recipes(id, servings, deleted_at, recipe_ingredients(id, section, quantity, unit, name, note, original_text, position))",
    )
    .eq("household_id", member.householdId)
    .gte("date", start)
    .lte("date", addDays(start, 6));
  if (error) throw error;

  const byDate = new Map(data.map((d) => [d.date, d]));
  return weekDays(start).map((date) => {
    const entry = byDate.get(date);
    if (!entry) return { date, dinner: null };
    const r = entry.recipe && !entry.recipe.deleted_at ? entry.recipe : null;
    return {
      date,
      dinner: {
        date,
        title: entry.title,
        note: entry.note,
        recipe: r
          ? {
              id: r.id,
              servings: r.servings,
              ingredients: [...r.recipe_ingredients]
                .sort((a, b) => a.position - b.position)
                .map((i) => ({
                  id: i.id,
                  section: i.section,
                  quantity: i.quantity,
                  unit: i.unit,
                  name: i.name,
                  note: i.note,
                  original_text: i.original_text,
                })),
            }
          : null,
      },
    };
  });
}

export type PlannableRecipe = { id: string; title: string; tags: string[] };

/** Shared recipes, the only kind that can go on the household plan. */
export async function getPlannableRecipes(): Promise<PlannableRecipe[]> {
  const member = await getCurrentMember();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recipes")
    .select("id, title, tags")
    .eq("household_id", member.householdId)
    .eq("visibility", "shared")
    .is("deleted_at", null)
    .order("title");
  if (error) throw error;
  return data;
}
