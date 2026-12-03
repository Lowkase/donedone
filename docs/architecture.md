# Architecture

Status: **Approved** (2026-11-28). Data model: [data-model.md](data-model.md). Security: [security.md](security.md).

## Stack

| Layer             | Choice                                                                                   |
| ----------------- | ---------------------------------------------------------------------------------------- |
| App               | Next.js (App Router), React, TypeScript strict                                           |
| UI                | Tailwind CSS, shadcn/ui, Lucide icons, Poppins via `next/font`                           |
| Validation        | Zod (shared by forms and server actions)                                                 |
| Data, auth, files | Supabase: Postgres with RLS, Auth (Google), Storage, Realtime (shopping list only)       |
| Hosting           | Vercel Hobby; Supabase Free                                                              |
| Tests             | pgTAP via `supabase test db` (permissions), Vitest (pure logic), Playwright (end-to-end) |
| Tooling           | pnpm, ESLint, Prettier, GitHub, GitHub Actions (CI and nightly backup)                   |

Exact versions are the current stable releases, checked against official docs when the project is set up.

## Environments

- **Local:** Supabase CLI (Docker) for the database, auth and storage; Next.js dev server. Seeded with test users and sample data.
- **Production:** one Supabase Free project and one Vercel project. Schema changes only through migrations in `supabase/migrations`.
- No separate staging environment (the Free plan allows two projects; the second is kept spare).

## Code structure

```
src/
  app/
    (auth)/sign-in/            Google sign-in, "not invited" page
    (app)/                     authenticated shell: tab bar / sidebar
      page.tsx                 Home
      shopping/ meals/ recipes/ lists/ trash/ settings/
    manifest.ts                PWA manifest
  features/                    one folder per module
    lists/ recipes/ meals/ household/
      actions.ts               server actions (Zod-validated)
      queries.ts               server-side reads
      schemas.ts               Zod schemas
      components/
  components/ui/               shadcn/ui components, restyled by tokens
  components/                  app-wide components (shell, quick add, visibility badge, empty states)
  lib/supabase/                server and browser clients (@supabase/ssr), generated types
  styles/                      tokens (CSS variables) and Tailwind theme
supabase/
  migrations/  seed.sql  tests/   (pgTAP)
scripts/                       one-off tools (binder recipe import)
e2e/                           Playwright
```

Modules depend on shared infrastructure (`lib`, `components`), not on each other, except for explicit links: meal plan → recipes (pick a recipe) and recipes / inventory → shopping (add items).

## Data access

- **Reads** run in Server Components with a Supabase client bound to the signed-in user's session cookie, so RLS applies to every query.
- **Writes** go through Server Actions: validate with Zod, call Supabase as the user, revalidate the affected route.
- **Optimistic updates** (`useOptimistic`) for frequent taps: ticking items, adding items, rating. Calls go through `safely()` so a dropped connection undoes the change with a message (D62).
- **Realtime:** the shopping list subscribes to changes on its items (after loading the member's session, so RLS applies) and re-fetches the page on any change, debounced; it also refreshes when the app returns to the foreground (D49).
- **No service-role key in the app.** It is used only by local scripts (binder import) and never shipped to the browser or Vercel.
- **Caching:** every authenticated route is dynamic. Nothing user-specific goes into shared caches. No service worker cache.

## Recipe URL import

Server Action fetches the URL (http/https only, private network addresses blocked, timeout and size limit), extracts the schema.org `Recipe` JSON-LD, and parses ingredient lines into quantity / unit / name where possible (keeping the original text otherwise). The result opens in the recipe form for review before saving.

## Scripts

One-off tools in `scripts/` run with Node's built-in TypeScript support (the package is an ES module; `allowImportingTsExtensions` lets scripts import app modules such as the ingredient parser). `scripts/import-recipes.ts` loads reviewed recipes (D54).

## Inventory paste import

Pasted text is split into lines and cleaned (bullets, numbering, blank lines removed). Lines are compared with the current list by normalized name (case, whitespace, simple plurals) to produce added / removed / unchanged. Nothing is saved until confirmed.

## PWA

Web app manifest, icons (including Apple touch icon), standalone display, theme colour, iOS safe-area insets. No offline support and no caching of authenticated pages.

## Backups

Nightly GitHub Action (`.github/workflows/backup.yml`, `scripts/backup.sh`): Supabase CLI dump of roles, schema and data (weekly also photos), encrypted with age, kept 30–35 days as artifacts (D66). Restore with `scripts/restore.sh`; tested on a freshly migrated database.
