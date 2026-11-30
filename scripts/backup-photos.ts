// Downloads every recipe photo into a folder, for the nightly backup.
//   SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node scripts/backup-photos.ts <folder>
// Without those variables it uses the local Supabase stack.

import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { createClient } from "@supabase/supabase-js";

const out = process.argv[2];
if (!out) throw new Error("Usage: node scripts/backup-photos.ts <folder>");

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

const { url, key } = connection();
const storage = createClient(url, key, { auth: { persistSession: false } }).storage.from(
  "recipe-photos",
);

async function walk(prefix: string): Promise<string[]> {
  const files: string[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await storage.list(prefix, { limit: 1000, offset });
    if (error) throw error;
    for (const entry of data) {
      const path = prefix ? `${prefix}/${entry.name}` : entry.name;
      // Folders have no id; files do.
      if (entry.id) files.push(path);
      else files.push(...(await walk(path)));
    }
    if (data.length < 1000) break;
  }
  return files;
}

const files = await walk("");
for (const path of files) {
  const { data, error } = await storage.download(path);
  if (error) throw new Error(`${path}: ${error.message}`);
  const target = join(out, path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, Buffer.from(await data.arrayBuffer()));
}
console.log(`Saved ${files.length} photos.`);
