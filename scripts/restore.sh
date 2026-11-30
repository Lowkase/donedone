#!/usr/bin/env bash
# Restores an encrypted backup into a database that already has DoneDone's
# migrations applied (a new Supabase project after `supabase db push`, or the
# local stack after `pnpm exec supabase db reset --no-seed`).
#   scripts/restore.sh <backup.tar.gz.age> <age-private-key-file> [database-url]
# Without a database URL it restores into the local stack. Photos are uploaded
# separately with scripts/restore-photos.ts (README → Backups).
set -euo pipefail

backup="$1"
key="$2"
db_url="${3:-}"

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
age -d -i "$key" "$backup" | tar -xzf - -C "$work"
echo "Backup from $(cat "$work/backup/created-at.txt")"

{
  echo "begin;"
  echo "set session_replication_role = replica;"
  # Rows the migrations already created; the backup has its own copies.
  echo "truncate private.settings;"
  echo "delete from storage.buckets where id = 'recipe-photos';"
  cat "$work/backup/data.sql"
  echo "commit;"
} > "$work/restore.sql"

if [[ -n "$db_url" ]]; then
  docker run --rm -i postgres:17 psql "$db_url" -v ON_ERROR_STOP=1 -q < "$work/restore.sql"
else
  docker exec -i supabase_db_donedone-2026 psql -U postgres -v ON_ERROR_STOP=1 -q < "$work/restore.sql"
fi
if [[ -d "$work/backup/photos" ]]; then
  mkdir -p restored-photos && cp -R "$work/backup/photos/." restored-photos/
  echo "Photos copied to ./restored-photos (upload them with scripts/restore-photos.ts)."
fi
echo "Database restored."
