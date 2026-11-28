import "server-only";

import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function getHouseholdMembers() {
  const member = await getCurrentMember();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("household_members")
    .select("user_id, role, created_at, profile:profiles(display_name, avatar_url)")
    .eq("household_id", member.householdId)
    .order("created_at");
  if (error) throw error;
  return data.flatMap((m) =>
    m.profile
      ? [
          {
            userId: m.user_id,
            role: m.role,
            displayName: m.profile.display_name,
            avatarUrl: m.profile.avatar_url,
            isYou: m.user_id === member.userId,
          },
        ]
      : [],
  );
}

/** Pending invites. RLS returns none for non-admins. */
export async function getPendingInvites() {
  const member = await getCurrentMember();
  if (member.role !== "admin") return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("household_invites")
    .select("id, email, role, created_at")
    .eq("household_id", member.householdId)
    .is("accepted_at", null)
    .order("created_at");
  if (error) throw error;
  return data;
}
