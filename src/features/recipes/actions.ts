"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import type { ActionResult } from "@/lib/action-result";
import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { parseIngredientLines } from "./ingredients";
import { extractRecipe, type ImportedRecipe } from "./recipe-import";
import { fetchPublicHtml } from "./safe-fetch";
import { parseSteps, recipeFormSchema } from "./schemas";

// Every action authorizes itself; RLS and the save_recipe function have the final say.
const NOT_ALLOWED: ActionResult = { ok: false, message: "You don’t have permission to do that." };
const FAILED: ActionResult = { ok: false, message: "That didn’t save. Try again." };
const id = z.uuid();

function fail(error: { code?: string; message?: string } | null): ActionResult {
  if (error && (error.code === "42501" || /not_allowed|not_owner/.test(error.message ?? ""))) {
    return NOT_ALLOWED;
  }
  return FAILED;
}

export async function saveRecipe(_: ActionResult, formData: FormData): Promise<ActionResult> {
  await getCurrentMember();
  const parsed = recipeFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      ok: false,
      message: "Check the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }
  const f = parsed.data;
  const ingredients = parseIngredientLines(f.ingredients);
  if (ingredients.length > 100) {
    return { ok: false, fieldErrors: { ingredients: ["Use 100 ingredients or fewer"] } };
  }

  const supabase = await createClient();
  const { data: recipeId, error } = await supabase.rpc("save_recipe", {
    recipe: {
      id: f.id ?? null,
      title: f.title,
      description: f.description,
      servings: f.servings,
      prep_minutes: f.prepMinutes,
      cook_minutes: f.cookMinutes,
      steps: parseSteps(f.steps),
      tags: f.tags,
      source_url: f.sourceUrl,
      visibility: f.visibility,
    },
    ingredients,
  });
  if (error || !recipeId) return fail(error);
  redirect(`/recipes/${recipeId}`);
}

export async function setRecipeVisibility(recipeId: string, visibility: "private" | "shared") {
  await getCurrentMember();
  if (!id.safeParse(recipeId).success || !["private", "shared"].includes(visibility)) {
    return NOT_ALLOWED;
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recipes")
    .update({ visibility })
    .eq("id", recipeId)
    .select("id");
  if (error) return fail(error);
  if (!data.length) return NOT_ALLOWED;
  refresh();
  return {
    ok: true,
    message:
      visibility === "private" ? "Only you can see this recipe now" : "Shared with the household",
  };
}

async function setDeleted(recipeId: string, deleted: boolean): Promise<ActionResult> {
  await getCurrentMember();
  if (!id.safeParse(recipeId).success) return NOT_ALLOWED;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recipes")
    .update({ deleted_at: deleted ? new Date().toISOString() : null })
    .eq("id", recipeId)
    .select("id");
  if (error) return fail(error);
  if (!data.length) return NOT_ALLOWED;
  refresh();
  return { ok: true, message: deleted ? "Moved to trash" : "Recipe restored" };
}

export async function trashRecipe(recipeId: string) {
  return setDeleted(recipeId, true);
}

export async function restoreRecipe(recipeId: string) {
  return setDeleted(recipeId, false);
}

export async function deleteRecipeForever(recipeId: string): Promise<ActionResult> {
  await getCurrentMember();
  if (!id.safeParse(recipeId).success) return NOT_ALLOWED;
  const supabase = await createClient();
  const { data: recipe } = await supabase
    .from("recipes")
    .select("photo_path")
    .eq("id", recipeId)
    .maybeSingle();
  const { data, error } = await supabase.from("recipes").delete().eq("id", recipeId).select("id");
  if (error) return fail(error);
  if (!data.length) return NOT_ALLOWED;
  if (recipe?.photo_path) await supabase.storage.from("recipe-photos").remove([recipe.photo_path]);
  refresh();
  return { ok: true, message: "Deleted forever" };
}

export async function rateRecipe(recipeId: string, stars: number | null): Promise<ActionResult> {
  const member = await getCurrentMember();
  if (!id.safeParse(recipeId).success) return NOT_ALLOWED;
  if (stars !== null && !z.number().int().min(1).max(5).safeParse(stars).success)
    return NOT_ALLOWED;

  const supabase = await createClient();
  let error;
  if (stars === null) {
    ({ error } = await supabase
      .from("recipe_ratings")
      .delete()
      .eq("recipe_id", recipeId)
      .eq("user_id", member.userId));
  } else {
    // Update first, insert if there's no rating yet (members can only update `stars`).
    const updated = await supabase
      .from("recipe_ratings")
      .update({ stars })
      .eq("recipe_id", recipeId)
      .eq("user_id", member.userId)
      .select("recipe_id");
    error = updated.error;
    if (!error && !updated.data?.length) {
      ({ error } = await supabase
        .from("recipe_ratings")
        .insert({ recipe_id: recipeId, user_id: member.userId, stars }));
    }
  }
  if (error) return fail(error);
  refresh();
  return { ok: true };
}

/**
 * Records a photo the browser has just uploaded (to {household}/{recipe}/…),
 * and removes the one it replaces.
 */
export async function setRecipePhoto(recipeId: string, path: string | null): Promise<ActionResult> {
  const member = await getCurrentMember();
  if (!id.safeParse(recipeId).success) return NOT_ALLOWED;
  if (path !== null && !path.startsWith(`${member.householdId}/${recipeId}/`)) return NOT_ALLOWED;

  const supabase = await createClient();
  const { data: before } = await supabase
    .from("recipes")
    .select("photo_path")
    .eq("id", recipeId)
    .maybeSingle();
  const { data, error } = await supabase
    .from("recipes")
    .update({ photo_path: path })
    .eq("id", recipeId)
    .select("id");
  if (error) return fail(error);
  if (!data.length) return NOT_ALLOWED;
  if (before?.photo_path && before.photo_path !== path) {
    await supabase.storage.from("recipe-photos").remove([before.photo_path]);
  }
  refresh();
  return { ok: true, message: path ? "Photo saved" : "Photo removed" };
}

const IMPORT_ERRORS: Record<string, string> = {
  private_address: "That address isn’t a public website.",
  not_html: "That link isn’t a web page.",
  too_large: "That page is too large to read.",
};

/** Reads a recipe from a public recipe page, for review in the form (D8). */
export async function importRecipeFromUrl(
  input: string,
): Promise<{ ok: true; recipe: ImportedRecipe } | { ok: false; message: string }> {
  await getCurrentMember();
  const url = z
    .url({ protocol: /^https?$/ })
    .max(2000)
    .safeParse(input.trim());
  if (!url.success) return { ok: false, message: "Enter a web address starting with http." };

  try {
    const page = await fetchPublicHtml(url.data);
    const recipe = extractRecipe(page.html, page.url);
    if (!recipe) {
      return {
        ok: false,
        message: "That page doesn’t include recipe details we can read. Add it by hand instead.",
      };
    }
    return { ok: true, recipe };
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    return {
      ok: false,
      message: IMPORT_ERRORS[code] ?? "Couldn’t open that page. Check the link and try again.",
    };
  }
}
