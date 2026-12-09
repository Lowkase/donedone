# Roadmap

Status: **Approved** (2026-11-28). Each phase ends with a production build, passing tests, and a commit series on GitHub. Phases are sequential; each depends on the one before.

## Phase 0 — Project setup ✅ (2026-11-28)

Next.js + TypeScript strict, Tailwind, shadcn/ui, ESLint/Prettier, pnpm; Supabase CLI running locally; `.env.example`, `README.md`, `CLAUDE.md`; GitHub repo and CI (lint, typecheck, unit tests, pgTAP, build).

**Done when:** a fresh clone runs locally from the README; CI is green on an empty app.

## Phase 1 — Foundation ✅ (2026-11-28)

Schema for profiles, households, members, invites; invite trigger; RLS helpers. Google sign-in, sign-out, "not invited" page. Design tokens, Poppins, app shell (tab bar, sidebar, sticky header), visibility badge, empty / loading / error patterns. (Quick-add moves to phase 3, D40.) Settings: household members, invite by email, remove member. PWA manifest and placeholder icon.

**Done when:** an invited Google account signs in and lands on Home; an uninvited one is refused; a non-member gets no data (pgTAP); the shell works on iPhone (installed to the home screen) and desktop; keyboard and screen-reader basics pass.

## Phase 2 — Lists (checklist and inventory) ✅ (2026-11-28)

Lists and items, private / shared, create / rename / delete with 30-day trash, reorder, clear ticked, pins on Home. Inventory: "used it", "add to shopping list" (wired up in phase 3), paste import with added / removed / unchanged preview.

**Done when:** pgTAP proves private lists and items are invisible to other members, admins included; the freezer can be replaced by a pasted ChatGPT list in under a minute on a phone.

## Phase 3 — Shopping ✅ (2026-11-29)

Household shopping list, store tags and store filter, quick add from anywhere, tick and clear, live updates between two phones, "add to shopping list" from inventory.

**Done when:** an item added on one phone appears on the other within seconds without refreshing; adding an item from Home takes two taps plus typing.

## Phase 4 — Recipes ✅ (2026-11-29, binder recipes pending photos)

Recipe CRUD, ingredients and steps, photos (compressed upload, private bucket), tags, search and filters, ratings with "To try" and "Family favourite", serving scaling, URL import with review, binder import script.

**Done when:** a recipe from a common recipe site imports with ingredients and steps intact; the binder recipes are loaded and spot-checked; private recipes and their photos are invisible to other members (pgTAP and a signed-URL check).

## Phase 5 — Meal plan ✅ (2026-11-29)

Sunday–Saturday week view, one dinner per day (recipe or free text), week navigation, "add ingredients to shopping list" with tick-to-add.

**Done when:** planning a week and building the grocery list from it works end to end on a phone.

## Phase 6 — Home and polish ✅ (2026-11-29)

Home: this week's dinners, shopping count, pinned lists, recipes to try. Accessibility review (WCAG 2.2 AA), responsive review on iPhone, iPad and desktop, error and empty states, performance check.

**Done when:** axe checks pass on every screen; Playwright covers sign-in, lists, shopping, recipes and meal plan.

## Phase 7 — Deployment

Supabase production project (Google provider, invite trigger, storage policies), Google Cloud OAuth client, Vercel project and environment variables, security headers, nightly encrypted backup to a private GitHub repo with a tested restore, production runbook in the README.

**Done when:** both of you are signed in on your iPhones in production, and a backup has been restored into a local database successfully.

**Status (2026-11-30):** live at https://donedone-two.vercel.app. Owner signed in on iPhone; first production backup restored locally with matching data. Remaining: the second member's invite and sign-in.

## Phase 8 — Shopping categories ✅ (2026-12-09)

The shopping list grouped by category in store-walk order, guessed from each item's name, with the household's corrections remembered (D72).

**Done when:** new items land in the right group without any extra taps, a moved item stays moved for everyone, and other households can't see the choices (pgTAP).

## Phase 9 — Meal plan week start ✅ (2026-12-09)

An admin picks which day the meal plan week starts on, for the whole household (D73).

**Done when:** the meal plan and Home's week follow the chosen day, and only admins can change it (pgTAP).

## Phase 10 — Feedback and what's new ✅ (2026-12-09)

A shared Feedback page for ideas, fixes and requests that coding sessions start from, and a once-per-person "What's new" popup after updates (D74, D75).

**Done when:** members send feedback and see everyone's, only admins change status (pgTAP), and the popup shows once per person across devices.

## Afterwards

Use it for a few weeks, then decide on: Claude API dictation for inventory (D13), dark mode, and the next module from [future-modules.md](future-modules.md).
