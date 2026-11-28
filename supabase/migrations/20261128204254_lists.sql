-- Lists: checklists and inventories (D19). Shopping lists arrive in phase 3.
-- Privacy rules: docs/security.md. A private list and its items are visible to
-- their owner only, admins included.

create type public.list_kind as enum ('checklist', 'inventory');
create type public.visibility as enum ('private', 'shared');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.lists (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  kind public.list_kind not null,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  visibility public.visibility not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- In the trash when set; purged 30 days later (D11).
  deleted_at timestamptz,
  deleted_by uuid references public.profiles (id) on delete set null
);

create index lists_household_idx on public.lists (household_id);
create index lists_owner_idx on public.lists (owner_id);

create table public.list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.lists (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  amount text check (amount is null or char_length(amount) <= 40),
  note text check (note is null or char_length(note) <= 500),
  done boolean not null default false,
  done_at timestamptz,
  position double precision not null default 0,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index list_items_list_idx on public.list_items (list_id, position);

create table public.list_pins (
  user_id uuid not null references public.profiles (id) on delete cascade,
  list_id uuid not null references public.lists (id) on delete cascade,
  position double precision not null default 0,
  created_at timestamptz not null default now(),
  primary key (user_id, list_id)
);

create index list_pins_list_idx on public.list_pins (list_id);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- Can the current user see this list (and therefore its items)?
create function private.can_access_list(target_list uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.lists l
    where l.id = target_list
      and private.is_household_member(l.household_id)
      and (l.visibility = 'shared' or l.owner_id = (select auth.uid()))
  );
$$;

-- Can the current user change this list's items? (Visible and not in the trash.)
create function private.can_edit_list_items(target_list uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.lists l
    where l.id = target_list
      and l.deleted_at is null
      and private.is_household_member(l.household_id)
      and (l.visibility = 'shared' or l.owner_id = (select auth.uid()))
  );
$$;

revoke all on function private.can_access_list(uuid) from public;
revoke all on function private.can_edit_list_items(uuid) from public;
grant execute on function private.can_access_list(uuid) to authenticated;
grant execute on function private.can_edit_list_items(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Guards (rules RLS can't express per column)
-- ---------------------------------------------------------------------------

create function private.guard_list_update()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if new.id <> old.id or new.household_id <> old.household_id
     or new.owner_id <> old.owner_id or new.kind <> old.kind
     or new.created_at <> old.created_at then
    raise exception 'immutable_columns';
  end if;

  -- Requests without a signed-in user are maintenance (migrations, the purge job).
  if uid is not null then
    -- Only the owner changes who can see a list.
    if new.visibility <> old.visibility and old.owner_id <> uid then
      raise exception 'not_owner' using hint = 'Only the owner can change who sees a list.';
    end if;

    -- Moving to or from the trash: the owner, or an admin for a shared list (D11).
    if new.deleted_at is distinct from old.deleted_at then
      if old.owner_id <> uid
         and not (old.visibility = 'shared' and private.is_household_admin(old.household_id)) then
        raise exception 'not_allowed' using hint = 'Only the owner or an admin can delete a shared list.';
      end if;
      new.deleted_by := case when new.deleted_at is null then null else uid end;
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

create trigger lists_guard_update
  before update on public.lists
  for each row execute function private.guard_list_update();

create function private.guard_list_item_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.list_id <> old.list_id or new.created_by is distinct from old.created_by then
      raise exception 'immutable_columns';
    end if;
    new.updated_at := now();
  end if;
  if new.done and (tg_op = 'INSERT' or not old.done) then
    new.done_at := now();
  elsif not new.done then
    new.done_at := null;
  end if;
  return new;
end;
$$;

create trigger list_items_guard_write
  before insert or update on public.list_items
  for each row execute function private.guard_list_item_write();

-- ---------------------------------------------------------------------------
-- Inventory paste import: apply a reviewed diff in one transaction.
-- Runs as the caller, so every change still passes RLS.
-- ---------------------------------------------------------------------------

create function public.apply_list_import(
  target_list uuid,
  remove_ids uuid[],
  amount_updates jsonb,
  additions jsonb
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  next_position double precision;
begin
  if not private.can_edit_list_items(target_list) then
    raise exception 'not_allowed';
  end if;

  delete from public.list_items
  where list_id = target_list and id = any (coalesce(remove_ids, '{}'));

  update public.list_items li
  set amount = nullif(u.amount, '')
  from jsonb_to_recordset(coalesce(amount_updates, '[]')) as u (id uuid, amount text)
  where li.id = u.id and li.list_id = target_list;

  select coalesce(max(position), 0) into next_position
  from public.list_items where list_id = target_list;

  insert into public.list_items (list_id, name, amount, position, created_by)
  select target_list, a.item ->> 'name', nullif(a.item ->> 'amount', ''), next_position + a.ord,
         (select auth.uid())
  from jsonb_array_elements(coalesce(additions, '[]')) with ordinality as a (item, ord);
end;
$$;

revoke all on function public.apply_list_import(uuid, uuid[], jsonb, jsonb) from public, anon;
grant execute on function public.apply_list_import(uuid, uuid[], jsonb, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- Trash purge (30 days, D11), daily via pg_cron
-- ---------------------------------------------------------------------------

create function private.purge_trash()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.lists where deleted_at < now() - interval '30 days';
$$;

revoke all on function private.purge_trash() from public, authenticated;

create extension if not exists pg_cron;
select cron.schedule('purge-trash', '17 9 * * *', 'select private.purge_trash()');

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.lists enable row level security;
alter table public.list_items enable row level security;
alter table public.list_pins enable row level security;

revoke all on public.lists, public.list_items, public.list_pins from anon;

-- lists
create policy "Owners see their lists; members see shared lists"
  on public.lists for select to authenticated
  using (
    private.is_household_member(household_id)
    and (visibility = 'shared' or owner_id = (select auth.uid()))
  );

create policy "Members create their own lists"
  on public.lists for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and private.is_household_member(household_id)
    and deleted_at is null
  );

create policy "Owners edit their lists; members edit shared lists"
  on public.lists for update to authenticated
  using (
    private.is_household_member(household_id)
    and (visibility = 'shared' or owner_id = (select auth.uid()))
  )
  with check (
    private.is_household_member(household_id)
    and (visibility = 'shared' or owner_id = (select auth.uid()))
  );

create policy "Owners, or admins for shared lists, permanently delete trashed lists"
  on public.lists for delete to authenticated
  using (
    deleted_at is not null
    and private.is_household_member(household_id)
    and (
      owner_id = (select auth.uid())
      or (visibility = 'shared' and private.is_household_admin(household_id))
    )
  );

-- list_items
create policy "Items are visible with their list"
  on public.list_items for select to authenticated
  using (private.can_access_list(list_id));

create policy "Items are added to visible lists outside the trash"
  on public.list_items for insert to authenticated
  with check (private.can_edit_list_items(list_id) and created_by = (select auth.uid()));

create policy "Items are edited on visible lists outside the trash"
  on public.list_items for update to authenticated
  using (private.can_edit_list_items(list_id))
  with check (private.can_edit_list_items(list_id));

create policy "Items are removed from visible lists outside the trash"
  on public.list_items for delete to authenticated
  using (private.can_edit_list_items(list_id));

-- list_pins
create policy "People see their own pins"
  on public.list_pins for select to authenticated
  using (user_id = (select auth.uid()) and private.can_access_list(list_id));

create policy "People pin lists they can see"
  on public.list_pins for insert to authenticated
  with check (user_id = (select auth.uid()) and private.can_access_list(list_id));

create policy "People reorder their own pins"
  on public.list_pins for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "People unpin their own pins"
  on public.list_pins for delete to authenticated
  using (user_id = (select auth.uid()));

-- Column-level limits on top of RLS.
revoke insert, update on public.lists from authenticated;
grant insert (household_id, owner_id, kind, name, visibility) on public.lists to authenticated;
grant update (name, visibility, deleted_at) on public.lists to authenticated;

revoke insert, update on public.list_items from authenticated;
grant insert (list_id, name, amount, note, done, position, created_by) on public.list_items to authenticated;
grant update (name, amount, note, done, position) on public.list_items to authenticated;

revoke update on public.list_pins from authenticated;
grant update (position) on public.list_pins to authenticated;
