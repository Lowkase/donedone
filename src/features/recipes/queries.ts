import "server-only";

import { notFound } from "next/navigation";

import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export type RecipeStatus = "favourite" | "to-try" | null;

export type RecipeSummary = {
  id: string;
  title: string;
  visibility: "private" | "shared";
  tags: string[];
  totalMinutes: number | null;
  photoUrl: string | null;
  averageStars: number | null;
  ratingCount: number;
  status: RecipeStatus;
  /** Lower-cased title, tags and ingredient names, for search. */
  searchText: string;
};

export type RecipeIngredient = {
  id: string;
  section: string | null;
  quantity: number | null;
  unit: string | null;
  name: string;
  note: string | null;
  original_text: string;
};

export type RecipeDetail = {
  id: string;
  title: string;
  description: string | null;
  servings: number | null;
  prepMinutes: number | null;
  cookMinutes: number | null;
  steps: string[];
  tags: string[];
  sourceUrl: string | null;
  photoPath: string | null;
  photoUrl: string | null;
  visibility: "private" | "shared";
  householdId: string;
  ownerName: string;
  isOwner: boolean;
  canTrash: boolean;
  ingredients: RecipeIngredient[];
  ratings: { userId: string; name: string; stars: number }[];
  myStars: number | null;
  status: RecipeStatus;
};

/** "To try" until someone rates it; "Family favourite" with 2+ ratings, all 4★ or more (D16). */
export function recipeStatus(stars: number[]): RecipeStatus {
  if (stars.length === 0) return "to-try";
  if (stars.length >= 2 && stars.every((s) => s >= 4)) return "favourite";
  return null;
}

/** Short-lived signed URLs for private photos. Signed as the member, so RLS applies. */
async function signPhotos(supabase: Supabase, paths: string[]) {
  const urls = new Map<string, string>();
  if (!paths.length) return urls;
  const { data } = await supabase.storage.from("recipe-photos").createSignedUrls(paths, 60 * 60);
  for (const entry of data ?? []) {
    if (entry.path && entry.signedUrl) urls.set(entry.path, entry.signedUrl);
  }
  return urls;
}

export async function getRecipes(): Promise<RecipeSummary[]> {
  const member = await getCurrentMember();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recipes")
    .select(
      "id, title, visibility, tags, prep_minutes, cook_minutes, photo_path, recipe_ratings(stars), recipe_ingredients(name)",
    )
    .eq("household_id", member.householdId)
    .is("deleted_at", null)
    .order("title");
  if (error) throw error;

  const urls = await signPhotos(
    supabase,
    data.flatMap((r) => (r.photo_path ? [r.photo_path] : [])),
  );

  return data.map((r) => {
    const stars = r.recipe_ratings.map((x) => x.stars);
    const total = (r.prep_minutes ?? 0) + (r.cook_minutes ?? 0);
    return {
      id: r.id,
      title: r.title,
      visibility: r.visibility,
      tags: r.tags,
      totalMinutes: total || null,
      photoUrl: r.photo_path ? (urls.get(r.photo_path) ?? null) : null,
      averageStars: stars.length ? stars.reduce((a, b) => a + b, 0) / stars.length : null,
      ratingCount: stars.length,
      status: recipeStatus(stars),
      searchText: [r.title, ...r.tags, ...r.recipe_ingredients.map((i) => i.name)]
        .join(" ")
        .toLowerCase(),
    };
  });
}

export async function getRecipe(recipeId: string): Promise<RecipeDetail> {
  const member = await getCurrentMember();
  const supabase = await createClient();
  const { data: r } = await supabase
    .from("recipes")
    .select(
      `id, household_id, title, description, servings, prep_minutes, cook_minutes, steps, tags,
       source_url, photo_path, visibility, owner_id, deleted_at,
       owner:profiles!recipes_owner_id_fkey(display_name),
       recipe_ingredients(id, section, quantity, unit, name, note, original_text, position),
       recipe_ratings(user_id, stars, rater:profiles(display_name))`,
    )
    .eq("id", recipeId)
    .maybeSingle();
  if (!r || r.deleted_at) notFound();

  const urls = await signPhotos(supabase, r.photo_path ? [r.photo_path] : []);
  const isOwner = r.owner_id === member.userId;
  const ratings = r.recipe_ratings.map((x) => ({
    userId: x.user_id,
    name: x.rater?.display_name ?? "Someone",
    stars: x.stars,
  }));

  return {
    id: r.id,
    title: r.title,
    description: r.description,
    servings: r.servings,
    prepMinutes: r.prep_minutes,
    cookMinutes: r.cook_minutes,
    steps: r.steps,
    tags: r.tags,
    sourceUrl: r.source_url,
    photoPath: r.photo_path,
    photoUrl: r.photo_path ? (urls.get(r.photo_path) ?? null) : null,
    visibility: r.visibility,
    householdId: r.household_id,
    ownerName: r.owner?.display_name ?? "Someone",
    isOwner,
    canTrash: isOwner || (r.visibility === "shared" && member.role === "admin"),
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
    ratings,
    myStars: ratings.find((x) => x.userId === member.userId)?.stars ?? null,
    status: recipeStatus(ratings.map((x) => x.stars)),
  };
}

export type TrashedRecipe = {
  id: string;
  title: string;
  deletedAt: string;
  deletedByName: string | null;
  canManage: boolean;
};

export async function getTrashedRecipes(): Promise<TrashedRecipe[]> {
  const member = await getCurrentMember();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recipes")
    .select(
      "id, title, visibility, owner_id, deleted_at, deleted_by_profile:profiles!recipes_deleted_by_fkey(display_name)",
    )
    .eq("household_id", member.householdId)
    .not("deleted_at", "is", null)
    .order("deleted_at", { ascending: false });
  if (error) throw error;
  return data.map((r) => ({
    id: r.id,
    title: r.title,
    deletedAt: r.deleted_at!,
    deletedByName: r.deleted_by_profile?.display_name ?? null,
    canManage:
      r.owner_id === member.userId || (r.visibility === "shared" && member.role === "admin"),
  }));
}
