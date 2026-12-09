# DoneDone

A private household app for our family: lists, shopping, recipes and a weekly dinner plan.
Invite-only, Google sign-in, installable on iPhone as a web app.

Project docs live in [`docs/`](docs/): start with [requirements](docs/requirements.md),
[architecture](docs/architecture.md) and the [roadmap](docs/roadmap.md).

## Stack

Next.js (App Router) · React · TypeScript (strict) · Tailwind CSS · shadcn/ui (Base UI) · Lucide ·
Supabase (Postgres, Auth, RLS, Storage, Realtime) · Zod · Vitest · Playwright · Vercel

## Prerequisites

- Node.js 24+
- pnpm, via Corepack: `corepack enable pnpm` (the version is pinned in `package.json`)
- A Docker-compatible runtime (Docker Desktop or OrbStack) for the local Supabase stack

## Setup

```bash
pnpm install
pnpm db:start            # start local Supabase (loads Google OAuth values from supabase/.env)
pnpm db:reset            # apply migrations and the local seed
pnpm env:local           # write .env.local from the running local stack
pnpm dev                 # http://localhost:3000
```

Local Supabase Studio runs at http://127.0.0.1:54323.

### Signing in locally

- **Test accounts:** the seed invites `alex@example.test` (admin) and `sam@example.test` (member).
  `pnpm test:e2e` creates them with the password in `e2e/support/accounts.ts`; after that, use the
  "Test accounts (local only)" form on the sign-in page.
- **Your Google account:** needs a Google OAuth client (see Deployment) and an invite. In local
  Studio's SQL editor run `select private.create_household('Our household', 'you@gmail.com');`
  or insert a row into `household_invites` for the seeded household.

## Scripts

| Command                                        | What it does                                                                           |
| ---------------------------------------------- | -------------------------------------------------------------------------------------- |
| `pnpm dev` / `pnpm build` / `pnpm start`       | Next.js dev server, production build, production server                                |
| `pnpm lint` / `pnpm typecheck` / `pnpm format` | ESLint, TypeScript, Prettier                                                           |
| `pnpm test`                                    | Unit tests (Vitest)                                                                    |
| `pnpm test:e2e`                                | End-to-end tests (Playwright; run `pnpm exec playwright install chromium webkit` once) |
| `pnpm db:start` / `pnpm db:stop`               | Start and stop local Supabase                                                          |
| `pnpm db:reset`                                | Rebuild the local database from migrations and seed                                    |
| `pnpm db:test`                                 | Database permission tests (pgTAP)                                                      |
| `pnpm db:types`                                | Regenerate TypeScript types from the local schema                                      |

## Database changes

All schema changes are migrations in `supabase/migrations/`, created with
`pnpm exec supabase migration new <name>`. Run `pnpm db:reset`, `pnpm db:test` and `pnpm db:types`
after each one.

## Deployment

Production is one Supabase project (Free) and one Vercel project (Hobby). Nothing secret is
committed; values live in the Supabase, Vercel and GitHub dashboards.

### Supabase (once)

1. Create a project (the current one is in US East, D67). Keep the database password in a password manager.
2. Apply the schema from this repo: `pnpm exec supabase login`, then
   `pnpm exec supabase link --project-ref <ref>` and `pnpm exec supabase db push --remote`.
   (`db push` never runs `seed.sql`.)
3. **Authentication → Sign In / Providers:** turn **Email off** (important: D24) and **Google on**
   with the OAuth client ID and secret.
4. **Authentication → URL Configuration:** Site URL `https://<vercel-domain>`, redirect URL
   `https://<vercel-domain>/auth/callback`.
5. **SQL editor:** create the household with yourself as admin:
   `select private.create_household('Our household', 'you@gmail.com');`

### Google OAuth client

- Authorized JavaScript origin: `https://<vercel-domain>`
- Authorized redirect URI: `https://<ref>.supabase.co/auth/v1/callback`
- While the app is in Testing mode, add every household member under **Audience → Test users**
  (as well as inviting them in DoneDone).

### Vercel

Environment variables (Production): `NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL`. Never set
`NEXT_PUBLIC_ENABLE_TEST_SIGN_IN`. Pushes to `main` deploy automatically.

### Feedback and what's new

Coding sessions start from the household's open feedback. Claude reads it with a read-only query, using your Supabase CLI login:

```bash
pnpm exec supabase db query --remote --read-only "select kind, status, created_at, body from public.feedback where status in ('new','planned') order by created_at"
```

After shipping, add a note at the top of `UPDATES` in `src/features/updates/updates.ts`; everyone sees it once.

### Schema changes later

New migrations are applied with `pnpm exec supabase db push --remote` after CI passes.

## Backups

The **Backup** workflow runs nightly (database) and weekly on Sundays (database and photos), and on
demand from the Actions tab. Each backup is encrypted with [age](https://age-encryption.org) and kept
as a workflow artifact for 30–35 days.

Setup (once):

1. `age-keygen -o donedone-backup.key` — keep this file **only** in your password manager.
2. GitHub → Settings → Secrets and variables → Actions:
   - variable `BACKUP_AGE_RECIPIENT`: the public key line (`age1…`) printed by the command above;
   - secrets `SUPABASE_DB_URL` (Supabase → Connect → Session pooler URI, with the password),
     `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (for photos).

Restore:

1. Download the artifact from the Actions run.
2. Into a fresh project that has the migrations applied (or locally after
   `pnpm exec supabase db reset --no-seed`):
   `scripts/restore.sh donedone-….tar.gz.age donedone-backup.key [database-url]`
3. Photos, if the backup has them: `node scripts/restore-photos.ts restored-photos`
   (with `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` set for production).

A full restore into a freshly migrated local database was tested on 2026-11-30: every table's row
count matched.
