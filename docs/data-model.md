# Data model

Status: **Approved** (2026-11-28). All tables live in Postgres (Supabase) with RLS enabled; policies are summarized in [security.md](security.md). Only v1 tables are listed. Every table has `created_at`; editable ones have `updated_at`.

## Household and people

| Table               | Key columns                                                                                                       | Notes                                                                                                            |
| ------------------- | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `profiles`          | `id` (= auth user id), `display_name`, `avatar_url`, `last_seen_update` (newest "What's new" note dismissed, D75) | Created when an invited user first signs in.                                                                     |
| `households`        | `id`, `name`, `week_starts_on` (0 = Sunday … 6 = Saturday, admins set it; D73)                                    |                                                                                                                  |
| `household_members` | `household_id`, `user_id`, `role` (`admin` \| `member`)                                                           | Primary key on both ids; a user belongs to one household (D37). The last admin can't be removed or demoted.      |
| `household_invites` | `id`, `household_id`, `email`, `role`, `invited_by`, `accepted_at`                                                | A trigger on new auth users rejects any email without a pending invite, then creates the profile and membership. |

Supporting objects in the non-API `private` schema: `settings` (single row; `allow_email_auth`), membership helpers used by policies, and `create_household(name, admin_email)` for bootstrapping a household from the SQL editor.

## Lists

| Table                 | Key columns                                                                                                                                     | Notes                                                                               |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `lists`               | `id`, `household_id`, `owner_id`, `kind` (`checklist` \| `inventory` \| `shopping`), `name`, `visibility` (`private` \| `shared`), `deleted_at` | One shopping list per household (partial unique index). `deleted_at` = in trash.    |
| `list_items`          | `id`, `list_id`, `name`, `amount` (text), `store_id`, `note`, `done`, `done_at`, `position`, `created_by`                                       | Visibility comes from the parent list. `amount` is free text ("2 L", "3 bags").     |
| `stores`              | `id`, `household_id`, `name` (unique per household, ignoring case)                                                                              | Store tags for shopping items.                                                      |
| `shopping_categories` | `household_id`, `item_key` (normalized name), `category` (enum, store-walk order)                                                               | The household's own category choices; the app guesses the rest from the name (D72). |
| `list_pins`           | `user_id`, `list_id`, `position`                                                                                                                | Lists each person pins to Home.                                                     |

`list_items.store_id` tags a shopping item with a store (same household only, enforced by trigger); removing a store clears the tag. `public.get_shopping_list()` returns the household's shopping list, creating it on first use. `list_items` is in the `supabase_realtime` publication for live updates.

Lists functions: `private.can_access_list` / `can_edit_list_items` (used by policies), `public.apply_list_import(list, remove_ids, amount_updates, additions)` (applies a reviewed paste import in one transaction, as the caller so RLS still applies), and `private.purge_trash()` (run daily by `pg_cron`).

## Recipes

| Table                | Key columns                                                                                                                                                                                                   | Notes                                                                                                                                                   |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `recipes`            | `id`, `household_id`, `owner_id`, `visibility`, `title`, `description`, `servings`, `prep_minutes`, `cook_minutes`, `steps` (text[]), `tags` (text[]), `source_url`, `photo_path`, `deleted_at`, `deleted_by` | Search over title, tags and ingredient names happens in the app (D51). Saved with ingredients in one step by `public.save_recipe(recipe, ingredients)`. |
| `recipe_ingredients` | `id`, `recipe_id`, `position`, `section`, `quantity` (numeric, nullable), `unit`, `name`, `note`, `original_text`                                                                                             | Parsed when possible; `original_text` keeps what was written.                                                                                           |
| `recipe_ratings`     | `recipe_id`, `user_id`, `stars` (1–5)                                                                                                                                                                         | One per person per recipe. "To try" and "Family favourite" are computed, not stored.                                                                    |

## Meal plan

| Table               | Key columns                                                                         | Notes                                                                                                                                      |
| ------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `meal_plan_entries` | `id`, `household_id`, `date`, `recipe_id` (nullable), `title`, `note`, `created_by` | One dinner per household per date (unique). The title is always stored; `recipe_id` optionally links a shared recipe (D57). Always shared. |

## Feedback

| Table      | Columns                                                                                                                          | Notes                                                                                         |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `feedback` | `id`, `household_id`, `kind` (request, fix, feedback), `body`, `status` (new, planned, done, declined), `created_by`, timestamps | Shared with the household. Only admins change status; only the author changes the text (D74). |

"What's new" notes aren't in the database: they live in `src/features/updates/updates.ts` and ship with the code (D75).

## Storage

- Bucket `recipe-photos` (private). Path: `{household_id}/{recipe_id}/{file}`. Access mirrors the recipe's visibility; the app shows photos via short-lived signed URLs. Photos are resized and compressed in the browser before upload.

## Conventions

- UUID primary keys; `household_id` on every top-level record, even with one household.
- Soft delete (`deleted_at`) only for lists and recipes (the trash); items are hard-deleted.
- Trash older than 30 days is purged by a scheduled job.
- TypeScript types are generated from the schema after each migration.
- Shared concepts (owner, visibility, household) are columns repeated per table, not a generic "records" table.
