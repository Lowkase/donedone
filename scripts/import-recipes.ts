// Loads reviewed recipes (for example, transcribed from the family binder) into a household.
//
//   node scripts/import-recipes.ts <recipes.json> --owner you@gmail.com            (dry run)
//   node scripts/import-recipes.ts <recipes.json> --owner you@gmail.com --apply    (writes)
//
// Local by default: reads the local Supabase URL and service-role key from `supabase status`.
// For production, set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your shell for this one
// command (never in a file in the repo). Recipes whose title already exists are skipped.
// File format: scripts/recipes.example.json.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

import { createClient } from "@supabase/supabase-js";

import { parseIngredientLines } from "../src/features/recipes/ingredients.ts";

type InputRecipe = {
  title: string;
  description?: string;
  servings?: number;
  prepMinutes?: number;
  cookMinutes?: number;
  ingredients: string[];
  steps: string[];
  tags?: string[];
  sourceUrl?: string;
  visibility?: "shared" | "private";
};

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--"));
const owner = args[args.indexOf("--owner") + 1];
const apply = args.includes("--apply");
if (!file || !owner || args.indexOf("--owner") === -1) {
  console.error(
    "Usage: node scripts/import-recipes.ts <recipes.json> --owner you@gmail.com [--apply]",
  );
  process.exit(1);
}

function connection() {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return {
      url: process.env.SUPABASE_URL,
      key: process.env.SUPABASE_SERVICE_ROLE_KEY,
      where: "production",
    };
  }
  const status = JSON.parse(
    execFileSync("pnpm", ["exec", "supabase", "status", "-o", "json"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }),
  ) as { API_URL: string; SERVICE_ROLE_KEY?: string; SECRET_KEY?: string };
  return {
    url: status.API_URL,
    key: (status.SECRET_KEY ?? status.SERVICE_ROLE_KEY)!,
    where: "local",
  };
}

const recipes = JSON.parse(readFileSync(file, "utf8")) as InputRecipe[];
if (!Array.isArray(recipes)) throw new Error("The file must contain a JSON array of recipes.");

const { url, key, where } = connection();
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

const { data: users } = await db.auth.admin.listUsers({ perPage: 1000 });
const user = users?.users.find((u) => u.email?.toLowerCase() === owner.toLowerCase());
if (!user) throw new Error(`No account for ${owner}. Sign in to the app once first.`);
const { data: member } = await db
  .from("household_members")
  .select("household_id")
  .eq("user_id", user.id)
  .single();
if (!member) throw new Error(`${owner} isn't in a household.`);

const { data: existing } = await db
  .from("recipes")
  .select("title")
  .eq("household_id", member.household_id);
const taken = new Set((existing ?? []).map((r) => r.title.trim().toLowerCase()));

console.log(
  `${apply ? "Importing" : "Dry run:"} ${recipes.length} recipes into the ${where} database for ${owner}`,
);
let added = 0;
for (const r of recipes) {
  const title = r.title?.trim();
  if (!title || !Array.isArray(r.ingredients) || !Array.isArray(r.steps)) {
    console.log(`  ! skipped an entry without a title, ingredients or steps`);
    continue;
  }
  if (taken.has(title.toLowerCase())) {
    console.log(`  = ${title} (already there)`);
    continue;
  }
  const ingredients = parseIngredientLines(r.ingredients.join("\n"));
  console.log(`  + ${title} (${ingredients.length} ingredients, ${r.steps.length} steps)`);
  taken.add(title.toLowerCase());
  if (!apply) continue;

  const { data: recipe, error } = await db
    .from("recipes")
    .insert({
      household_id: member.household_id,
      owner_id: user.id,
      visibility: r.visibility ?? "shared",
      title,
      description: r.description?.trim() || null,
      servings: r.servings ?? null,
      prep_minutes: r.prepMinutes ?? null,
      cook_minutes: r.cookMinutes ?? null,
      steps: r.steps.map((s) => s.trim()).filter(Boolean),
      tags: [...new Set((r.tags ?? ["binder"]).map((t) => t.trim().toLowerCase()).filter(Boolean))],
      source_url: r.sourceUrl ?? null,
    })
    .select("id")
    .single();
  if (error) throw new Error(`${title}: ${error.message}`);
  const { error: ingError } = await db
    .from("recipe_ingredients")
    .insert(ingredients.map((i, position) => ({ ...i, recipe_id: recipe.id, position })));
  if (ingError) throw new Error(`${title} ingredients: ${ingError.message}`);
  added++;
}
console.log(apply ? `Done: ${added} added.` : "Nothing written. Add --apply to import.");
