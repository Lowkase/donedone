"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import type { ActionResult } from "@/lib/action-result";
import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import type { FeedbackKind, FeedbackStatus } from "./labels";
import { feedbackIdSchema, feedbackSchema, feedbackStatusSchema } from "./schemas";

const NOT_ALLOWED: ActionResult = { ok: false, message: "You don’t have permission to do that." };
const FAILED: ActionResult = { ok: false, message: "That didn’t save. Try again." };

export async function sendFeedback(_: ActionResult, formData: FormData): Promise<ActionResult> {
  const member = await getCurrentMember();
  const parsed = feedbackSchema.safeParse({
    kind: formData.get("kind"),
    body: formData.get("body"),
  });
  if (!parsed.success) return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const supabase = await createClient();
  const { error } = await supabase.from("feedback").insert({
    household_id: member.householdId,
    kind: parsed.data.kind as FeedbackKind,
    body: parsed.data.body,
    created_by: member.userId,
  });
  if (error) return FAILED;
  refresh();
  return { ok: true, message: "Thanks, it’s on the list" };
}

/** Admins only; the database refuses anyone else (D74). */
export async function setFeedbackStatus(id: string, status: string): Promise<ActionResult> {
  const member = await getCurrentMember();
  if (member.role !== "admin") return NOT_ALLOWED;
  const parsed = feedbackStatusSchema.safeParse({ id, status });
  if (!parsed.success) return FAILED;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("feedback")
    .update({ status: parsed.data.status as FeedbackStatus })
    .eq("id", parsed.data.id)
    .select("id");
  if (error) return FAILED;
  if (!data.length) return NOT_ALLOWED;
  refresh();
  return { ok: true };
}

/** The author or an admin. */
export async function deleteFeedback(id: string): Promise<ActionResult> {
  await getCurrentMember();
  const parsed = feedbackIdSchema.safeParse(id);
  if (!parsed.success) return FAILED;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("feedback")
    .delete()
    .eq("id", parsed.data)
    .select("id");
  if (error) return FAILED;
  if (!data.length) return NOT_ALLOWED;
  refresh();
  return { ok: true, message: "Deleted" };
}
