/**
 * Reads schema.org Recipe data (JSON-LD) from a recipe page's HTML (D8).
 * Pure functions; fetching happens in the server action.
 */

export type ImportedRecipe = {
  title: string;
  description: string | null;
  servings: number | null;
  prepMinutes: number | null;
  cookMinutes: number | null;
  ingredients: string[];
  steps: string[];
  tags: string[];
  sourceUrl: string;
};

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type JsonObject = { [key: string]: Json };

const isObject = (v: Json | undefined): v is JsonObject =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** ISO 8601 duration ("PT1H30M", "P0DT45M") → minutes. */
export function parseDuration(value: Json | undefined): number | null {
  if (typeof value !== "string") return null;
  const m = /^P(?:(\d+)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+)S)?)?$/i.exec(
    value.trim(),
  );
  if (!m) return null;
  const minutes =
    Number(m[1] ?? 0) * 1440 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) + Number(m[4] ?? 0) / 60;
  return minutes > 0 ? Math.round(minutes) : null;
}

const decodeEntities = (text: string) =>
  text
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#039;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)));

/** Strips tags and entities, collapses whitespace. */
export function cleanText(value: Json | undefined): string {
  if (typeof value !== "string") return "";
  return decodeEntities(value.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function asArray(value: Json | undefined): Json[] {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

function isRecipe(node: JsonObject) {
  return asArray(node["@type"]).some((t) => typeof t === "string" && t.toLowerCase() === "recipe");
}

/** Finds Recipe nodes in a JSON-LD document (top level, arrays or @graph). */
function findRecipe(node: Json): JsonObject | null {
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findRecipe(child);
      if (found) return found;
    }
    return null;
  }
  if (!isObject(node)) return null;
  if (isRecipe(node)) return node;
  for (const key of ["@graph", "mainEntity", "mainEntityOfPage"]) {
    const found = node[key] !== undefined ? findRecipe(node[key]!) : null;
    if (found) return found;
  }
  return null;
}

function stepsFrom(value: Json | undefined): string[] {
  const steps: string[] = [];
  for (const entry of asArray(value)) {
    if (typeof entry === "string") {
      // Some sites put every step in one string, separated by line breaks.
      steps.push(...entry.split(/\n+/).map(cleanText).filter(Boolean));
    } else if (isObject(entry)) {
      if (entry.itemListElement !== undefined) steps.push(...stepsFrom(entry.itemListElement));
      else {
        const text = cleanText(entry.text ?? entry.name);
        if (text) steps.push(text);
      }
    }
  }
  return steps;
}

function servingsFrom(value: Json | undefined): number | null {
  for (const entry of asArray(value)) {
    const n = typeof entry === "number" ? entry : Number(/\d+/.exec(String(entry))?.[0]);
    if (Number.isFinite(n) && n >= 1 && n <= 100) return Math.round(n);
  }
  return null;
}

function tagsFrom(recipe: JsonObject): string[] {
  const words = [
    ...asArray(recipe.recipeCategory),
    ...asArray(recipe.recipeCuisine),
    ...asArray(recipe.keywords),
  ]
    .flatMap((t) => (typeof t === "string" ? t.split(",") : []))
    .map((t) => cleanText(t).toLowerCase())
    .filter((t) => t && t.length <= 30);
  return [...new Set(words)].slice(0, 6);
}

/** All JSON-LD blocks in the page. Malformed blocks are skipped. */
function jsonLdBlocks(html: string): Json[] {
  const blocks: Json[] = [];
  const pattern =
    /<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  for (const match of html.matchAll(pattern)) {
    try {
      blocks.push(JSON.parse(match[1]!.trim()) as Json);
    } catch {
      // ignore
    }
  }
  return blocks;
}

/** The recipe on the page, or null when the page has no recipe data. */
export function extractRecipe(html: string, sourceUrl: string): ImportedRecipe | null {
  for (const block of jsonLdBlocks(html)) {
    const recipe = findRecipe(block);
    if (!recipe) continue;
    const title = cleanText(recipe.name).slice(0, 150);
    if (!title) continue;
    return {
      title,
      description: cleanText(recipe.description).slice(0, 2000) || null,
      servings: servingsFrom(recipe.recipeYield),
      prepMinutes: parseDuration(recipe.prepTime),
      cookMinutes: parseDuration(recipe.cookTime) ?? parseDuration(recipe.totalTime),
      ingredients: asArray(recipe.recipeIngredient ?? recipe.ingredients)
        .map(cleanText)
        .filter(Boolean)
        .map((line) => line.slice(0, 300))
        .slice(0, 100),
      steps: stepsFrom(recipe.recipeInstructions).slice(0, 100),
      tags: tagsFrom(recipe),
      sourceUrl,
    };
  }
  return null;
}
