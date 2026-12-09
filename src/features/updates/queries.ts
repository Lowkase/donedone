import "server-only";

import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { UPDATES, unseenUpdates } from "./updates";

/** "What's new" notes the signed-in person hasn't dismissed (D75). */
export async function getUnseenUpdates() {
  const member = await getCurrentMember();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("last_seen_update, created_at")
    .eq("id", member.userId)
    .single();
  if (error) return [];
  return unseenUpdates(UPDATES, data.last_seen_update, data.created_at.slice(0, 10));
}
