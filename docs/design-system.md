# Design system

Derived from the visual character of plurilogai.com (inspected 2026-11-28). We take its feel, not its assets: no logo, illustrations, copy or code are reused.

## What we take from the reference

- White page with a faint grid (1px `#F4F4F5` lines every 32px), with white cards and navigation sitting on top (D45).
- Poppins at three weights (400, 500, 600) with slightly negative letter-spacing.
- Neutrals from Tailwind's zinc scale; a warm near-black for primary actions.
- Almost no shadow. Cards are separated by a 1px light border and a 1px bottom shadow.
- 16px card radius, 8–12px button radius, pill-shaped badges.
- Small uppercase "eyebrow" labels coloured by category (blue, amber, grey).
- Sticky header: white at 90% opacity, background blur, hairline bottom border.
- Soft accent tints: cream, pale blue, peach.

## Where we deviate, and why

- **Contrast:** the reference's blue (`#4880E6`) is about 3.9:1 on white, which fails WCAG AA for small text. We use a darker blue for text and keep the original only for tints.
- **Text size:** the reference uses 11–12px for navigation and labels. An everyday phone app needs 16px for list items and inputs (16px also prevents iOS zooming in on focus) and at least 12px for metadata.
- **Secondary text:** zinc-600 for readable paragraphs, zinc-500 only for metadata.
- **Placeholders:** short and generic ("Add an item", "List name", "Search recipes"), never sample data; colour `--placeholder` (#76767f), the lightest grey that meets 4.5:1 (D71).
- **Dropdowns:** `NativeSelect` (the platform picker, wheel on iPhone) with a Lucide chevron 12px from the right edge; never the browser's own arrow.

## Tokens

Defined as CSS variables and mapped into Tailwind's theme (shadcn/ui convention). Light mode only in v1; names are semantic so a dark theme can be added later.

### Colour

| Token                         | Value                 | Use                                       |
| ----------------------------- | --------------------- | ----------------------------------------- |
| `--background`                | `#FFFFFF`             | Page                                      |
| `--grid-line` / `--grid-size` | `#F4F4F5` / `32px`    | Page grid                                 |
| `--card`                      | `#FFFFFF`             | Cards, sheets, inputs                     |
| `--muted`                     | `#F4F4F5`             | Hover rows, subtle fills                  |
| `--foreground`                | `#18181B`             | Primary text                              |
| `--foreground-secondary`      | `#52525B`             | Body copy, descriptions                   |
| `--foreground-muted`          | `#71717A`             | Metadata, placeholders                    |
| `--border`                    | `#E4E4E7`             | Card and input borders                    |
| `--border-faint`              | `#F4F4F5`             | Dividers within cards                     |
| `--primary`                   | `#1C1B1A`             | Primary buttons, FAB                      |
| `--primary-hover`             | `#2E2C2A`             |                                           |
| `--primary-foreground`        | `#FFFFFF`             |                                           |
| `--accent-blue` / `-tint`     | `#2F63C8` / `#EEF3FD` | Shared indicator, links, info, focus ring |
| `--accent-amber` / `-tint`    | `#B45309` / `#FEF3C7` | Recipes, "To try", warnings               |
| `--accent-peach` / `-tint`    | `#9A3412` / `#FBEDE8` | Meals, favourites                         |
| `--success` / `-tint`         | `#15803D` / `#DCFCE7` | Confirmations                             |
| `--danger` / `-tint`          | `#B91C1C` / `#FEE2E2` | Destructive actions, errors               |

All text and tint pairs to be verified at ≥4.5:1 when implemented.

### Typography

Poppins via `next/font` (self-hosted, OFL licence), weights 400 / 500 / 600.

| Role                     | Size / line height          | Weight                               | Tracking |
| ------------------------ | --------------------------- | ------------------------------------ | -------- |
| Page title               | 24/32 mobile, 30/38 desktop | 600                                  | -0.025em |
| Section title            | 20/28                       | 600                                  | -0.02em  |
| Card title               | 18/26                       | 600                                  | -0.015em |
| Body, list items, inputs | 16/24                       | 400                                  | -0.012em |
| Secondary                | 14/20                       | 400–500                              | -0.012em |
| Meta, eyebrow            | 12/16                       | 500–600 (eyebrow uppercase, +0.02em) |          |

### Spacing, radius, elevation

- Spacing: Tailwind's 4px scale. Page padding 16 (mobile), 24 (tablet), 32 (desktop). Card padding 16 (mobile), 24 (desktop).
- Radius (Tailwind names): `rounded-sm` 8px (chips), `rounded-lg` 12px (buttons, inputs), `rounded-xl` 16px (cards, dialogs, sheets), `rounded-full` (badges, avatars). shadcn components already use `lg` for controls and `xl` for cards.
- Elevation: `xs` = `0 1px 0 rgb(0 0 0 / 0.05)` (cards); `sm` = `0 1px 3px rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)` (primary buttons, popovers); `overlay` for sheets and dialogs only.

### Interaction

- Touch targets at least 44×44px (default button and input height is 44px).
- Focus: 2px `--accent-blue` ring with 2px offset, visible on keyboard focus only.
- Motion: 150ms colour transitions; 200–250ms ease-out for sheets and drawers; all motion disabled under `prefers-reduced-motion`.
- Breakpoints: Tailwind defaults. Below `md` (768px): bottom tab bar of six; the last, "More", opens a bottom sheet with Settings, Feedback, Trash and future modules (D68, D80). `md`–`lg`: icon-only sidebar. `lg`+ (1024px): full sidebar.
- Page content fills the width beside the sidebar at every size, with no maximum width; card grids add columns as the screen grows (up to 4 for lists, 6 for recipes). Text blocks keep a readable measure (`max-w-prose`). (D76)

### Icons

Lucide (shadcn/ui's default; thin, rounded, neutral). Sizes 16 (inline), 20 (default), 24 (tab bar); stroke 1.75.

### List colours (D79)

| Colour | Hex       | Muted text on it\* | Link (`--blue`) |
| ------ | --------- | ------------------ | --------------- |
| Yellow | `#fff6bf` | 7.1:1              | 5.1:1           |
| Orange | `#ffe8d1` | 6.5:1              | 4.7:1           |
| Pink   | `#fde2ea` | 6.4:1              | 4.6:1           |
| Purple | `#ece6fb` | 6.4:1              | 4.6:1           |
| Blue   | `#e0eeff` | 6.6:1              | 4.8:1           |
| Green  | `#daf3e3` | 6.6:1              | 4.8:1           |
| Teal   | `#d8f2f0` | 6.6:1              | 4.8:1           |
| Grey   | `#ececec` | 6.5:1              | 4.8:1           |

\* On a coloured surface `--muted-foreground` switches to `--foreground-secondary` (`#52525b`), because the lighter muted grey would sit just under 4.5:1. Surfaces use the `bg-list-surface` token, set per list by `listColorStyle()`; inputs keep their white background. Every colour is checked with axe in the end-to-end tests.

## Components

shadcn/ui on Tailwind, restyled through the tokens above. The reference site is itself zinc-based Tailwind, so this fits without fighting the library.

Patterns to establish: buttons, inputs, selects/comboboxes, checkboxes, cards, dialogs, drawers (bottom sheets on mobile, dialogs on desktop), tabs, list rows, badges, tooltips, toasts, empty, loading and error states, confirmation dialogs.

- **Private / shared indicator:** private shows a small lock icon; shared shows a blue "Shared" pill with a people icon. Shown on every list, recipe and inventory card and header.
- **Category eyebrows** (from the reference): small uppercase coloured label above card titles, e.g. "SHOPPING", "FREEZER", "TO TRY".
