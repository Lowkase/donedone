-- Shopping (phase 3): one shared shopping list per household (D15), optional
-- store tags (D20) and live updates on list items (D25).

-- ---------------------------------------------------------------------------
-- One shopping list per household, always shared and never in the trash
-- ---------------------------------------------------------------------------

alter table public.lists
  add constraint lists_shopping_is_shared check (kind <> 'shopping' or visibility = 'shared');

create unique index lists_one_shopping_list_idx
  on public.lists (household_id)
  where kind = 'shopping' and deleted_at is null;

create function private.guard_shopping_list()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.kind = 'shopping' and new.deleted_at is not null then
    raise exception 'shopping_list_locked' using hint = 'The shopping list can''t be deleted.';
  end if;
  return new;
end;
$$;

create trigger lists_guard_shopping
  before update on public.lists
  for each row execute function private.guard_shopping_list();

-- Returns the household's shopping list, creating it the first time.
-- Runs as the caller, so the usual list policies apply.
create function public.get_shopping_list()
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  hid uuid;
  list_id uuid;
begin
  select m.household_id into hid from public.household_members m where m.user_id = uid;
  if hid is null then
    raise exception 'not_allowed';
  end if;

  insert into public.lists (household_id, owner_id, kind, name, visibility)
  values (hid, uid, 'shopping', 'Shopping list', 'shared')
  on conflict (household_id) where kind = 'shopping' and deleted_at is null do nothing;

  select l.id into list_id from public.lists l
  where l.household_id = hid and l.kind = 'shopping' and l.deleted_at is null;
  return list_id;
end;
$$;

revoke all on function public.get_shopping_list() from public, anon;
grant execute on function public.get_shopping_list() to authenticated;

-- ---------------------------------------------------------------------------
-- Stores (tags on shopping items)
-- ---------------------------------------------------------------------------

create table public.stores (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  created_at timestamptz not null default now()
);

create unique index stores_household_name_idx on public.stores (household_id, lower(btrim(name)));

alter table public.list_items
  add column store_id uuid references public.stores (id) on delete set null;

create index list_items_store_idx on public.list_items (store_id);

-- A store tag must belong to the same household as the item's list.
create function private.guard_item_store()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.store_id is not null and not exists (
    select 1 from public.stores s
    join public.lists l on l.household_id = s.household_id
    where s.id = new.store_id and l.id = new.list_id
  ) then
    raise exception 'store_not_in_household';
  end if;
  return new;
end;
$$;

create trigger list_items_guard_store
  before insert or update of store_id on public.list_items
  for each row execute function private.guard_item_store();

alter table public.stores enable row level security;
revoke all on public.stores from anon;

create policy "Members see their household's stores"
  on public.stores for select to authenticated
  using (private.is_household_member(household_id));

create policy "Members add stores"
  on public.stores for insert to authenticated
  with check (private.is_household_member(household_id));

create policy "Members rename stores"
  on public.stores for update to authenticated
  using (private.is_household_member(household_id))
  with check (private.is_household_member(household_id));

create policy "Members remove stores"
  on public.stores for delete to authenticated
  using (private.is_household_member(household_id));

revoke insert, update on public.stores from authenticated;
grant insert (household_id, name) on public.stores to authenticated;
grant update (name) on public.stores to authenticated;

grant insert (store_id), update (store_id) on public.list_items to authenticated;

-- ---------------------------------------------------------------------------
-- Live updates (D25). Realtime applies the same RLS select policies, so a
-- member only receives changes to items they can already see.
-- ---------------------------------------------------------------------------

alter publication supabase_realtime add table public.list_items;
