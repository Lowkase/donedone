import { execFileSync } from "node:child_process";

import { createClient } from "@supabase/supabase-js";

import { ACCOUNTS, TEST_PASSWORD } from "./support/accounts";

/**
 * Creates the seeded test accounts in the local Supabase stack. Uses the local
 * service-role key read from `supabase status`; it never leaves this machine.
 */
export default async function globalSetup() {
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

  const admin = createClient(status.API_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: existing } = await admin.auth.admin.listUsers({ perPage: 100 });
  for (const { email } of Object.values(ACCOUNTS)) {
    const user = existing?.users.find((u) => u.email === email);
    if (user) {
      await admin.auth.admin.updateUserById(user.id, { password: TEST_PASSWORD });
      continue;
    }
    const { error } = await admin.auth.admin.createUser({
      email,
      password: TEST_PASSWORD,
      email_confirm: true,
    });
    if (error) throw new Error(`Could not create ${email}: ${error.message}. Run pnpm db:reset.`);
  }
}
