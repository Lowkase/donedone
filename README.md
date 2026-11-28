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

Documented in Phase 7 (Supabase production project, Google OAuth client, Vercel, backups).
Production checklist so far:

- Supabase Auth: enable **Google**, **disable Email**, set the site URL and redirect URL
  (`https://<domain>/auth/callback`).
- Create the household once from the SQL editor:
  `select private.create_household('Our household', 'admin@gmail.com');`
- Never set `NEXT_PUBLIC_ENABLE_TEST_SIGN_IN` in production.
