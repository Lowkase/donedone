-- Shopping categories (D72): the shopping list is grouped in store-walk order.
-- An item's category is guessed from its name in the app; when someone moves
-- an item to another category, the household's choice is remembered here and
-- wins over the guess from then on.

create type public.shopping_category as enum (
  'produce',
  'bakery',
  'deli',
  'meat',
  'dairy',
  'pantry',
  'snacks',
  'frozen',
  'household',
  'personal',
  'other'
);

create table public.shopping_categories (
  household_id uuid not null references public.households (id) on delete cascade,
  -- Normalized item name (lower case, no punctuation, last word singular).
  item_key text not null check (char_length(item_key) between 1 and 200),
  category public.shopping_category not null,
  updated_at timestamptz not null default now(),
  primary key (household_id, item_key)
);

alter table public.shopping_categories enable row level security;
revoke all on public.shopping_categories from anon;

create policy "Members see their household's categories"
  on public.shopping_categories for select to authenticated
  using (private.is_household_member(household_id));

create policy "Members remember categories"
  on public.shopping_categories for insert to authenticated
  with check (private.is_household_member(household_id));

create policy "Members change categories"
  on public.shopping_categories for update to authenticated
  using (private.is_household_member(household_id))
  with check (private.is_household_member(household_id));

create policy "Members forget categories"
  on public.shopping_categories for delete to authenticated
  using (private.is_household_member(household_id));

revoke insert, update on public.shopping_categories from authenticated;
grant insert (household_id, item_key, category) on public.shopping_categories to authenticated;
grant update (category, updated_at) on public.shopping_categories to authenticated;
