# Security and privacy

Status: **Approved** (2026-11-28).

## Authentication

- Supabase Auth with Google (OpenID Connect) only. No passwords stored by DoneDone.
- Sessions are Supabase's secure, HTTP-only cookies via `@supabase/ssr`, refreshed in middleware. Sign-out clears the session on the device.
- Google sign-in button uses Google's official brand assets.

## Authorization: who gets in

1. An admin invites an email address (`household_invites`).
2. A Postgres trigger on new auth users rejects any email without a pending invite, so uninvited Google accounts never get an account.
3. Even if a user existed without a membership, RLS returns no household data to them. The app shows a "no access" page.
4. Only Google accounts can join. The trigger rejects other providers unless `private.settings.allow_email_auth` is on, which only the local seed sets. **The Email provider must also be disabled in the production Supabase project**, so nobody can claim an invited address with a password.
5. A returning account without a household (for example a removed member who was invited again) joins through `accept_pending_invite()`, which reads the email from the signed session token, never from the caller.

Removing a member deletes their membership; their private records become inaccessible to everyone, including admins. What happens to their shared records (keep, reassign) is decided when removal is implemented.

## Authorization: who sees what

Enforced in Postgres RLS; the UI only reflects it.

| Record                                 | Read              | Edit                  | Delete / change visibility                            |
| -------------------------------------- | ----------------- | --------------------- | ----------------------------------------------------- |
| Private list or recipe (and its items) | Owner             | Owner                 | Owner                                                 |
| Shared list or recipe (and its items)  | Household members | Household members     | Trash: owner or admin. Visibility: owner (D41)        |
| Shopping list (D46)                    | Household members | Household members     | Never private, never trashed                          |
| Stores                                 | Household members | Household members     | Household members                                     |
| Meal plan entry                        | Household members | Household members     | Household members (links only to shared recipes, D57) |
| Household, members                     | Household members | Admin                 | Admin                                                 |
| Invites                                | Admin             | Admin                 | Admin                                                 |
| Feedback (D74)                         | Household members | Author; status: admin | Author or admin                                       |

- Admins have no special read access to private records.
- Membership checks use a `SECURITY DEFINER` helper (`is_household_member`, `is_household_admin`) to avoid recursive policies.
- Triggers block changing `owner_id`, `household_id` and `kind`, allow only the owner to change `visibility`, and allow only the owner (or an admin, for shared lists) to move a list to or from the trash.
- Items of a list in the trash can be read but not changed. Lists stay in the trash 30 days; a daily `pg_cron` job (`private.purge_trash`) deletes older ones.
- Storage policies on `recipe-photos` follow the recipe's visibility: photos live at `{household_id}/{recipe_id}/…`, and only people who can see (or edit) that recipe can read (or add) its photos. The bucket is private, 5 MB, images only.
- Realtime subscriptions respect the same RLS policies.
- Feedback: a trigger lets only admins change `status` and only the author change `body` or `kind`. Claude reads open feedback for coding sessions with `supabase db query --remote --read-only`, using the owner's CLI login; no keys are shared, and feedback text is treated as untrusted data (D74).

## Where private data could leak, and how it's prevented

| Surface                        | Protection                                                                                                                                                             |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Search, Home, lists of recipes | Same RLS-filtered queries; no separate search index.                                                                                                                   |
| Realtime                       | RLS applied to insert and update events; only the shopping list subscribes. Delete events carry only the deleted item's id and the screen ignores ids it doesn't show. |
| Caching                        | Authenticated routes are dynamic; no shared or service-worker caches.                                                                                                  |
| Photos                         | Private bucket, signed URLs, policies mirror the recipe.                                                                                                               |
| Exports and backups            | Backups are encrypted; no in-app export in v1.                                                                                                                         |
| Logs                           | No record contents in application logs.                                                                                                                                |

## Tests

pgTAP tests (run in CI against local Supabase) cover, at minimum:

- An unauthenticated user and a signed-in non-member see nothing.
- Member B cannot read, find, update or delete member A's private lists, items, recipes, ingredients, ratings or photos — including an admin as member B.
- A member cannot change another member's record visibility or owner.
- Only owner or admin can delete a shared list or recipe.
- Invite trigger rejects uninvited emails and accepts invited ones.

Playwright repeats the key cases through the UI with two test users.

## Other

- Server Actions validate all input with Zod; IDs are never trusted to imply access (RLS decides).
- Recipe URL import only fetches public http(s) pages: it resolves the host and refuses loopback, private, link-local and other internal addresses (checked again on every redirect, at most 3), times out after 8 seconds, refuses non-HTML and pages over 3 MB, and only reads JSON-LD. Imported text is reviewed in the form before saving.
- Secrets live in environment variables; `.env.example` documents them. The service-role key is never used by the deployed app.
- Environment files are protected three ways: `.gitignore` excludes every `.env*` file except `.env.example`; CI fails if any other `.env` file is ever committed; and `.claude/settings.json` denies Claude reading or editing `.env` files and force-adding ignored files to git.
- Security headers (D65) set in `next.config.ts`: Content Security Policy (self + Supabase; `unsafe-inline` for the framework's inline scripts), `frame-ancestors 'none'`, nosniff, referrer policy, HSTS, Permissions-Policy.
- Backups (D66) are encrypted before they leave the backup job; GitHub only ever stores ciphertext.
