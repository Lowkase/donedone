import "server-only";

import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import type { FeedbackKind, FeedbackStatus } from "./labels";

export type Feedback = {
  id: string;
  kind: FeedbackKind;
  body: string;
  status: FeedbackStatus;
  createdAt: string;
  authorName: string | null;
  /** The signed-in person wrote it, or is an admin. */
  canDelete: boolean;
};

/** Everything the household has sent, newest first (D74). */
export async function getFeedback() {
  const member = await getCurrentMember();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("feedback")
    .select("id, kind, body, status, created_at, created_by, author:profiles(display_name)")
    .eq("household_id", member.householdId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  const isAdmin = member.role === "admin";
  const items: Feedback[] = data.map((f) => ({
    id: f.id,
    kind: f.kind,
    body: f.body,
    status: f.status,
    createdAt: f.created_at,
    authorName: f.author?.display_name ?? null,
    canDelete: isAdmin || f.created_by === member.userId,
  }));
  return { items, isAdmin };
}
