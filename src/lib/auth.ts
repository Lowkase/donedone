import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

import type { Database } from "@/lib/supabase/database.types";

export type HouseholdRole = Database["public"]["Enums"]["household_role"];

export type CurrentMember = {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  householdId: string;
  householdName: string;
  /** First day of the meal plan week, 0 = Sunday (D73). */
  weekStartsOn: number;
  role: HouseholdRole;
};

/**
 * The signed-in person and their household. The single entry point for "who is
 * this?" on the server (data access layer). Deduplicated per request; never
 * cached across requests or users.
 *
 * Redirects to /sign-in without a valid session, and to /no-access when the
 * account has no household (for example after being removed).
 */
export const getCurrentMember = cache(async (): Promise<CurrentMember> => {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) redirect("/sign-in");

  const loadMembership = () =>
    supabase
      .from("household_members")
      .select(
        "role, household:households(id, name, week_starts_on), profile:profiles(display_name, avatar_url)",
      )
      .eq("user_id", userId)
      .maybeSingle();

  let { data: membership } = await loadMembership();

  // An existing account with a fresh invite (for example a re-invited member).
  if (!membership) {
    const { data: accepted } = await supabase.rpc("accept_pending_invite");
    if (accepted) ({ data: membership } = await loadMembership());
  }

  if (!membership?.household || !membership.profile) redirect("/no-access");

  return {
    userId,
    displayName: membership.profile.display_name,
    avatarUrl: membership.profile.avatar_url,
    householdId: membership.household.id,
    householdName: membership.household.name,
    weekStartsOn: membership.household.week_starts_on,
    role: membership.role,
  };
});

/** Same as getCurrentMember, but only for household admins. */
export async function requireAdmin(): Promise<CurrentMember> {
  const member = await getCurrentMember();
  if (member.role !== "admin") redirect("/");
  return member;
}
