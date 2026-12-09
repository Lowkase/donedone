import { ACCOUNTS, TEST_PASSWORD } from "./support/accounts";
import { localAdminClient, removeTestData } from "./support/cleanup";

/**
 * Creates the seeded test accounts in the local Supabase stack and clears what
 * earlier runs left behind. Uses the local service-role key only.
 */
export default async function globalSetup() {
  const admin = localAdminClient();

  const { data: existing } = await admin.auth.admin.listUsers({ perPage: 100 });
  const ids: Partial<Record<keyof typeof ACCOUNTS, string>> = {};
  for (const [account, { email }] of Object.entries(ACCOUNTS) as [
    keyof typeof ACCOUNTS,
    { email: string },
  ][]) {
    const user = existing?.users.find((u) => u.email === email);
    if (user) {
      await admin.auth.admin.updateUserById(user.id, { password: TEST_PASSWORD });
      ids[account] = user.id;
      continue;
    }
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: TEST_PASSWORD,
      email_confirm: true,
    });
    if (error) throw new Error(`Could not create ${email}: ${error.message}. Run pnpm db:reset.`);
    ids[account] = data.user.id;
  }

  await removeTestData(admin, Object.values(ids));

  // Tests rely on these roles; manual testing in the local app may have changed them.
  await admin.from("household_members").update({ role: "admin" }).eq("user_id", ids.admin!);
  await admin.from("household_members").update({ role: "member" }).eq("user_id", ids.member!);
  // Keep the "What's new" popup out of the way; its own test turns it back on.
  await admin
    .from("profiles")
    .update({ last_seen_update: "9999-12-31" })
    .in("id", Object.values(ids));
}
