"use server";

import { z } from "zod";

import type { ActionResult } from "@/lib/action-result";
import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { UPDATES } from "./updates";

const updateId = z.enum(UPDATES.map((u) => u.id) as [string, ...string[]]);

/** Records that the person has read the notes up to this one. */
export async function markUpdatesSeen(id: string): Promise<ActionResult> {
  const member = await getCurrentMember();
  const parsed = updateId.safeParse(id);
  if (!parsed.success) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ last_seen_update: parsed.data })
    .eq("id", member.userId);
  return { ok: !error };
}
