// Starts local Supabase with the Google OAuth credentials from supabase/.env
// (git-ignored). The values are passed to the CLI through its environment and
// never printed. Extra arguments are forwarded, e.g. `pnpm db:start -x studio`.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

if (existsSync("supabase/.env")) {
  process.loadEnvFile("supabase/.env");
}

const result = spawnSync("pnpm", ["exec", "supabase", "start", ...process.argv.slice(2)], {
  stdio: "inherit",
  env: process.env,
});
process.exit(result.status ?? 1);
