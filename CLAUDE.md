# DoneDone — instructions for Claude

@AGENTS.md

Private household app (lists, shopping, recipes, dinner plan) for one family. Not a commercial
product: keep it simple, secure and cheap to run (free tiers only unless the owner agrees).

## Source of truth

- `docs/requirements.md` — approved v1 scope. Don't build anything not listed there.
- `docs/decisions.md` — numbered decisions (D1…). Add a row for any new decision; never silently
  contradict one.
- `docs/architecture.md`, `docs/data-model.md`, `docs/security.md`, `docs/design-system.md`,
  `docs/roadmap.md`. Update them in the same change as the code they describe.

## Working rules

- Work phase by phase from `docs/roadmap.md`; get the owner's approval before starting a phase.
- Next.js here is v16 with Cache Components enabled. Read the bundled guides in
  `node_modules/next/dist/docs/` before using routing, caching, proxy, auth or server actions
  (especially `01-app/02-guides/authentication-with-cache-components.md`).
- Package manager is pnpm (pinned via `packageManager`). Don't add dependencies without a reason.
- Before calling work done: `pnpm lint && pnpm typecheck && pnpm test && pnpm build`, plus
  `pnpm db:test` when the database changed.

## Security rules (non-negotiable)

- Every app table has RLS enabled with policies; private records are visible to their owner only —
  admins included. See `docs/security.md`.
- Permissions are enforced in Postgres (RLS, triggers), never only in the UI.
- Every new table or policy gets pgTAP tests in `supabase/tests/` proving other members can't see
  private data.
- The service-role key is never used by the app or exposed to the browser.
- Validate all Server Action input with Zod. Never cache user-specific data in shared caches.
- Never commit secrets; `.env.example` lists every variable.

## Code conventions

- TypeScript strict; no `any`. Feature code lives in `src/features/<module>/`
  (`actions.ts`, `queries.ts`, `schemas.ts`, `components/`).
- UI: shadcn/ui components (Base UI) styled via the tokens in `src/app/globals.css`; Lucide icons
  only; Canadian English; sentence case.
- Mobile first, 44px touch targets, 16px inputs, WCAG 2.2 AA.
- Schema changes only through migrations in `supabase/migrations/`; regenerate types after.
- Small, meaningful commits.
