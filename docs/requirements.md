# Requirements — v1

Status: **Approved** (2026-11-28). Rationale for each point is in [decisions.md](decisions.md); build order is in [roadmap.md](roadmap.md).

## Household and access

- Google sign-in only. Access is invite-only: an admin invites an email address; only that Google account can create an account. (D4, D24)
- One household to start; nothing hardcoded to specific users or IDs.
- Roles: **admin** (invite and remove members, delete any shared container) and **member**.
- Every list and recipe has an owner and is **private** (owner only; admins cannot see it) or **shared** (all members). (D2, D5)
- Shared records: any member can edit them and their items. Deleting a whole shared list or recipe, or making it private, is limited to its owner or an admin. Deleted lists and recipes stay in a 30-day trash. (D11)
- Defaults: recipes, shopping list and inventories start shared; checklists start private. (D12)

## Lists

One system, three kinds (D19):

| Kind                             | Items                                           | Actions                                                                                                                                                                                     |
| -------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Checklist                        | name, done, optional note                       | add, tick, edit, reorder, delete; clear ticked                                                                                                                                              |
| Inventory (freezer, fridge, any) | name, optional amount                           | add, remove ("used it", with undo), "add to shopping list" (phase 3); **paste a list** to replace contents with a preview of added / removed / unchanged (D13); sorted alphabetically (D42) |
| Shopping                         | name, optional amount, optional store tag, done | see Shopping                                                                                                                                                                                |

- Create, rename, delete lists; choose private/shared.
- Pin lists to Home (per person).
- Optional list colour from a fixed set of light sticky-note shades (Yellow, Orange, Pink, Purple, Blue, Green, Teal, Grey), or none. It tints the list's items, its card on Lists and its pinned card on Home; shared lists show the same colour to everyone. No custom colours. (D79)
- No assignment, due dates, recurrence, subtasks or priorities in v1. (D17)

## Shopping

- One shared shopping list for the household, across all stores. (D15)
- Quick add without opening the list (name, then optional amount and store): an "Add" button on Home's shopping list card, on every screen size (D50, D69, D70).
- Optional store tag per item, created on the spot; filter by store for midweek trips, and items added while filtered get that store. No aisle grouping beyond categories. (D20, D47, D48)
- Grouped by category in the order a store is walked: Produce, Bakery, Deli and prepared, Meat and seafood, Dairy and eggs, Pantry, Snacks and drinks, Frozen, Household and cleaning, Personal care and pharmacy, Other. Each item's category is guessed from its name; moving an item to another category is remembered for the household. Ticked items collect under "In the cart". (D72)
- Tick items while shopping; "clear ticked" afterwards.
- Changes appear live on other members' phones. (D25)

## Recipes

- Create, edit, delete. Fields: title, photo, description, servings, prep time, cook time, ingredients (quantity, unit, name, note), steps, tags, source URL.
- Scale ingredient quantities by servings (where a quantity was parsed).
- Import from a URL using the site's schema.org recipe data; review before saving. (D8)
- Search by title, ingredient and tag; filter by tag, "Family favourite" and "To try".
- Ratings: each member gives 1–5 stars. "To try" = no ratings yet. "Family favourite" = at least two ratings, all 4 stars or more. (D16)
- One-time import of the ~100 binder recipes, prepared during development from photos and reviewed before loading. (D9)
- Units kept as written (metric and imperial). (D10)

## Meal plan

- Weekly view, one dinner per day. The week starts on Sunday unless an admin picks another first day in Settings; it applies to the whole household. (D21, D29, D73)
- A dinner is a recipe or free text ("Leftovers", "Takeout"), with an optional note.
- Move between weeks; copy is not required in v1.
- "Add ingredients to shopping list": show the recipe's ingredients, tick the ones needed, add them. (D30)
- Always shared with the household. (D35)

## Home

- This week's dinners, shopping list count with a shortcut, pinned lists, a few "To try" recipes.
- Pinned lists appear in each person's own order, set with "Reorder" (drag or up/down arrows). (D77)
- A pinned list shows its first four open items; "Show all" expands it to every item, and each person's choice is remembered per list. (D78)

## Feedback and what's new

- A Feedback page (under "More" on phones, in the sidebar on larger screens) where anyone sends an idea or request, something that's not working, or other feedback. Everyone in the household sees all of it, grouped by status: New, Planned, Done, Won't do. Admins change the status; the author or an admin can delete. (D74)
- Feedback feeds coding sessions: Claude reads open items from production with a read-only query and proposes chunks of work for the owner to approve. (D74)
- After an update ships, a "What's new" popup shows each person the notes they haven't seen, once per person across devices. Notes are written with the code and approved by the owner; people who joined later don't get older notes. (D75)

## Platform and experience

- Responsive, mobile-first; bottom tab bar on phones (Home · Shopping · Meals · Recipes · Lists · More), sidebar on tablet and desktop. (D22, D68)
- One Trash page for deleted lists and recipes, in the main navigation: under "More" on phones, in the sidebar on larger screens. (D68)
- Installable PWA, no offline mode, no caching of private data. (D28) An offline banner shows when there's no connection, and failed saves say so. (D62)
- Light mode only. (D27)
- WCAG 2.2 AA, checked automatically on every screen. (D61)
- Canadian English.

## Not in v1

In-app AI, calendar, reminders and notifications, offline use, per-store aisle order, assignment and due dates, inventory dates and thresholds, dark mode, sharing with specific members only. Future modules are listed in [future-modules.md](future-modules.md).
