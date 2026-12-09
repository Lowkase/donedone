import { execFileSync } from "node:child_process";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { ACCOUNTS } from "./accounts";

/** Local service-role client, read from `supabase status`. Never leaves this machine. */
export function localAdminClient() {
  const status = JSON.parse(
    execFileSync("pnpm", ["exec", "supabase", "status", "-o", "json"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }),
  ) as { API_URL: string; SERVICE_ROLE_KEY?: string; SECRET_KEY?: string };
  const key = status.SECRET_KEY ?? status.SERVICE_ROLE_KEY;
  if (!status.API_URL.includes("127.0.0.1") || !key) {
    throw new Error("End-to-end tests only run against the local Supabase stack.");
  }
  return createClient(status.API_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * Deletes what the test accounts created, so they don't clutter the local app:
 * their lists (never the household shopping list, which others share), recipes and photos, their
 * items on shared lists, and stores named "E2E …".
 */
export async function removeTestData(admin: SupabaseClient, userIds: string[]) {
  if (!userIds.length) return;
  await admin.from("lists").delete().in("owner_id", userIds).neq("kind", "shopping");
  const { data: recipes } = await admin
    .from("recipes")
    .select("photo_path")
    .in("owner_id", userIds)
    .not("photo_path", "is", null);
  const photos = (recipes ?? []).map((r) => r.photo_path as string);
  if (photos.length) await admin.storage.from("recipe-photos").remove(photos);
  await admin.from("recipes").delete().in("owner_id", userIds);
  await admin.from("list_items").delete().in("created_by", userIds);
  await admin.from("feedback").delete().in("created_by", userIds);
  // Category choices remembered by tests use "e2e …" item names.
  await admin.from("shopping_categories").delete().like("item_key", "e2e %");
  await admin.from("meal_plan_entries").delete().in("created_by", userIds);
  await admin.from("stores").delete().like("name", "E2E %");
}

export async function testAccountIds(admin: SupabaseClient) {
  const emails = new Set<string>(Object.values(ACCOUNTS).map((a) => a.email));
  const { data } = await admin.auth.admin.listUsers({ perPage: 100 });
  return (data?.users ?? []).filter((u) => u.email && emails.has(u.email)).map((u) => u.id);
}
