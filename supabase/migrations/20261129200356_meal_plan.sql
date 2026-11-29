-- Meal plan (phase 5): one dinner per household per day (D21), always shared (D35).

create table public.meal_plan_entries (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  date date not null,
  -- Optional link to a shared recipe. The title is always stored, so the plan
  -- still reads correctly if the recipe is renamed, deleted or made private.
  recipe_id uuid references public.recipes (id) on delete set null,
  title text not null check (char_length(btrim(title)) between 1 and 150),
  note text check (note is null or char_length(note) <= 300),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (household_id, date)
);

-- Only shared recipes from the same household can be planned: a dinner is
-- visible to the whole household, so it must never point at a private recipe.
create function private.guard_meal_plan_entry()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and (new.household_id <> old.household_id or new.date <> old.date) then
    raise exception 'immutable_columns';
  end if;
  if new.recipe_id is not null
     and (tg_op = 'INSERT' or new.recipe_id is distinct from old.recipe_id)
     and not exists (
       select 1 from public.recipes r
       where r.id = new.recipe_id
         and r.household_id = new.household_id
         and r.visibility = 'shared'
         and r.deleted_at is null
     ) then
    raise exception 'recipe_not_shared' using hint = 'Only shared recipes can be planned.';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger meal_plan_entries_guard
  before insert or update on public.meal_plan_entries
  for each row execute function private.guard_meal_plan_entry();

alter table public.meal_plan_entries enable row level security;
revoke all on public.meal_plan_entries from anon;

create policy "Members see their household's meal plan"
  on public.meal_plan_entries for select to authenticated
  using (private.is_household_member(household_id));

create policy "Members plan dinners"
  on public.meal_plan_entries for insert to authenticated
  with check (private.is_household_member(household_id) and created_by = (select auth.uid()));

create policy "Members change planned dinners"
  on public.meal_plan_entries for update to authenticated
  using (private.is_household_member(household_id))
  with check (private.is_household_member(household_id));

create policy "Members clear planned dinners"
  on public.meal_plan_entries for delete to authenticated
  using (private.is_household_member(household_id));

revoke insert, update on public.meal_plan_entries from authenticated;
grant insert (household_id, date, recipe_id, title, note, created_by)
  on public.meal_plan_entries to authenticated;
grant update (recipe_id, title, note) on public.meal_plan_entries to authenticated;
