"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import type { ActionResult } from "@/lib/action-result";
import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import {
  displayNameSchema,
  householdNameSchema,
  inviteSchema,
  memberIdSchema,
  roleChangeSchema,
  weekStartSchema,
} from "./schemas";

// Every action authorizes itself; RLS is the final gate. A write that RLS
// filters out affects zero rows, which we report as "not allowed".
const NOT_ALLOWED: ActionResult = { ok: false, message: "You don’t have permission to do that." };
const FAILED: ActionResult = { ok: false, message: "That didn’t save. Try again." };

export async function updateDisplayName(
  _: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const member = await getCurrentMember();
  const parsed = displayNameSchema.safeParse({ displayName: formData.get("displayName") });
  if (!parsed.success) return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({ display_name: parsed.data.displayName })
    .eq("id", member.userId)
    .select("id");
  if (error) return FAILED;
  if (!data.length) return NOT_ALLOWED;
  refresh();
  return { ok: true, message: "Name updated" };
}

export async function renameHousehold(_: ActionResult, formData: FormData): Promise<ActionResult> {
  const member = await getCurrentMember();
  if (member.role !== "admin") return NOT_ALLOWED;
  const parsed = householdNameSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("households")
    .update({ name: parsed.data.name })
    .eq("id", member.householdId)
    .select("id");
  if (error) return FAILED;
  if (!data.length) return NOT_ALLOWED;
  refresh();
  return { ok: true, message: "Household renamed" };
}

/** Admins choose which day the meal plan week starts on (D73). */
export async function setWeekStart(_: ActionResult, formData: FormData): Promise<ActionResult> {
  const member = await getCurrentMember();
  if (member.role !== "admin") return NOT_ALLOWED;
  const parsed = weekStartSchema.safeParse({ weekStartsOn: formData.get("weekStartsOn") });
  if (!parsed.success) return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("households")
    .update({ week_starts_on: parsed.data.weekStartsOn })
    .eq("id", member.householdId)
    .select("id");
  if (error) return FAILED;
  if (!data.length) return NOT_ALLOWED;
  refresh();
  return { ok: true, message: "Week start saved" };
}

export async function inviteMember(_: ActionResult, formData: FormData): Promise<ActionResult> {
  const member = await getCurrentMember();
  if (member.role !== "admin") return NOT_ALLOWED;
  const parsed = inviteSchema.safeParse({
    email: formData.get("email"),
    role: formData.get("role") ?? "member",
  });
  if (!parsed.success) return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const supabase = await createClient();
  const { error } = await supabase.from("household_invites").insert({
    household_id: member.householdId,
    email: parsed.data.email,
    role: parsed.data.role,
    invited_by: member.userId,
  });
  if (error?.code === "23505") {
    return { ok: false, fieldErrors: { email: ["That email already has a pending invite"] } };
  }
  if (error) return error.code === "42501" ? NOT_ALLOWED : FAILED;
  refresh();
  return {
    ok: true,
    message: `Invited ${parsed.data.email}. They can now sign in with that Google account.`,
  };
}

export async function cancelInvite(inviteId: string): Promise<ActionResult> {
  const member = await getCurrentMember();
  if (member.role !== "admin" || !memberIdSchema.safeParse(inviteId).success) return NOT_ALLOWED;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("household_invites")
    .delete()
    .eq("id", inviteId)
    .select("id");
  if (error) return FAILED;
  if (!data.length) return NOT_ALLOWED;
  refresh();
  return { ok: true, message: "Invite cancelled" };
}

export async function removeMember(userId: string): Promise<ActionResult> {
  const member = await getCurrentMember();
  if (member.role !== "admin" || !memberIdSchema.safeParse(userId).success) return NOT_ALLOWED;
  if (userId === member.userId) return { ok: false, message: "You can’t remove yourself." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("household_members")
    .delete()
    .eq("household_id", member.householdId)
    .eq("user_id", userId)
    .select("user_id");
  if (error?.message.includes("last_admin")) {
    return { ok: false, message: "A household needs at least one admin." };
  }
  if (error) return FAILED;
  if (!data.length) return NOT_ALLOWED;
  refresh();
  return { ok: true, message: "Member removed" };
}

export async function changeRole(userId: string, role: string): Promise<ActionResult> {
  const member = await getCurrentMember();
  const parsed = roleChangeSchema.safeParse({ userId, role });
  if (member.role !== "admin" || !parsed.success) return NOT_ALLOWED;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("household_members")
    .update({ role: parsed.data.role })
    .eq("household_id", member.householdId)
    .eq("user_id", parsed.data.userId)
    .select("user_id");
  if (error?.message.includes("last_admin")) {
    return { ok: false, message: "A household needs at least one admin." };
  }
  if (error) return FAILED;
  if (!data.length) return NOT_ALLOWED;
  refresh();
  return { ok: true, message: parsed.data.role === "admin" ? "Made admin" : "Changed to member" };
}
