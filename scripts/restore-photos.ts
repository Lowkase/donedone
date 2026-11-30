// Uploads photos unpacked by scripts/restore.sh back into the recipe-photos bucket.
//   SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node scripts/restore-photos.ts restored-photos
// Without those variables it uses the local Supabase stack.

import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { createClient } from "@supabase/supabase-js";

const dir = process.argv[2] ?? "restored-photos";

function connection() {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { url: process.env.SUPABASE_URL, key: process.env.SUPABASE_SERVICE_ROLE_KEY };
  }
  const status = JSON.parse(
    execFileSync("pnpm", ["exec", "supabase", "status", "-o", "json"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }),
  ) as { API_URL: string; SERVICE_ROLE_KEY?: string; SECRET_KEY?: string };
  return { url: status.API_URL, key: (status.SECRET_KEY ?? status.SERVICE_ROLE_KEY)! };
}

const files = (function walk(d: string): string[] {
  return readdirSync(d).flatMap((n) =>
    statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)],
  );
})(dir);

const { url, key } = connection();
const storage = createClient(url, key, { auth: { persistSession: false } }).storage.from(
  "recipe-photos",
);
for (const file of files) {
  const path = relative(dir, file);
  const { error } = await storage.upload(path, readFileSync(file), {
    contentType: "image/jpeg",
    upsert: true,
  });
  if (error) throw new Error(`${path}: ${error.message}`);
}
console.log(`Uploaded ${files.length} photos.`);
