#!/usr/bin/env bash
# Dumps the database (roles, schema, data) and recipe photos, then encrypts the
# lot with age for the public key in BACKUP_AGE_RECIPIENT.
#   scripts/backup.sh <output-file.tar.gz.age> [--with-photos]
# Production: set SUPABASE_DB_URL, SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
# Without them it backs up the local Supabase stack. See README → Backups.
set -euo pipefail

out="$1"
with_photos="${2:-}"
: "${BACKUP_AGE_RECIPIENT:?Set BACKUP_AGE_RECIPIENT to the backup public key (age1…)}"

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/backup"

target=()
if [[ -n "${SUPABASE_DB_URL:-}" ]]; then target=(--remote="$SUPABASE_DB_URL"); fi

supabase() { pnpm exec supabase "$@" </dev/null; }
supabase db dump ${target[@]+"${target[@]}"} --role-only -f "$work/backup/roles.sql"
supabase db dump ${target[@]+"${target[@]}"} -f "$work/backup/schema.sql"
# Unused Supabase storage features that can't be written back on restore.
exclude="storage.buckets_vectors,storage.vector_indexes,storage.buckets_analytics,storage.iceberg_namespaces,storage.iceberg_tables,storage.lifecycle_abandoned_artifacts,storage.bucket_lifecycle_states,supabase_functions.hooks"
supabase db dump ${target[@]+"${target[@]}"} --data-only --use-copy -x "$exclude" -f "$work/backup/data.sql"

if [[ "$with_photos" == "--with-photos" ]]; then
  node scripts/backup-photos.ts "$work/backup/photos"
fi

date -u +"%Y-%m-%dT%H:%M:%SZ" > "$work/backup/created-at.txt"
tar -C "$work" -czf - backup | age -r "$BACKUP_AGE_RECIPIENT" > "$out"
echo "Encrypted backup written to $out ($(du -h "$out" | cut -f1))."
