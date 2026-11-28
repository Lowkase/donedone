-- Household foundation: profiles, households, memberships, invites.
-- Access model: docs/security.md. Every table has RLS; anon has no access.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create type public.household_role as enum ('admin', 'member');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 80),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.household_members (
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.household_role not null default 'member',
  created_at timestamptz not null default now(),
  primary key (household_id, user_id),
  -- v1: a person belongs to one household (D37).
  unique (user_id)
);

create table public.household_invites (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  email text not null check (email = lower(btrim(email)) and email like '%_@_%'),
  role public.household_role not null default 'member',
  invited_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  accepted_by uuid references public.profiles (id) on delete set null
);

-- One open invite per email address.
create unique index household_invites_pending_email_idx
  on public.household_invites (email)
  where accepted_at is null;

create index household_invites_household_idx on public.household_invites (household_id);

-- ---------------------------------------------------------------------------
-- Helpers (private schema: not exposed through the API)
-- ---------------------------------------------------------------------------

create function private.is_household_member(target_household uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.household_members m
    where m.household_id = target_household
      and m.user_id = (select auth.uid())
  );
$$;

create function private.is_household_admin(target_household uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.household_members m
    where m.household_id = target_household
      and m.user_id = (select auth.uid())
      and m.role = 'admin'
  );
$$;

create function private.shares_household_with(other_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.household_members mine
    join public.household_members theirs on theirs.household_id = mine.household_id
    where mine.user_id = (select auth.uid())
      and theirs.user_id = other_user
  );
$$;

revoke all on function private.is_household_member(uuid) from public;
revoke all on function private.is_household_admin(uuid) from public;
revoke all on function private.shares_household_with(uuid) from public;
grant execute on function private.is_household_member(uuid) to authenticated;
grant execute on function private.is_household_admin(uuid) to authenticated;
grant execute on function private.shares_household_with(uuid) to authenticated;

create function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Private settings (not reachable through the API)
-- ---------------------------------------------------------------------------

create table private.settings (
  id boolean primary key default true check (id),
  -- Allows email/password accounts (local development and tests only).
  allow_email_auth boolean not null default false
);
insert into private.settings default values;

-- ---------------------------------------------------------------------------
-- Invite-only sign-up (D4, D24)
-- Runs inside the auth.users insert: raising an exception aborts the sign-up.
-- ---------------------------------------------------------------------------

create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  invite public.household_invites%rowtype;
  provider text := coalesce(new.raw_app_meta_data ->> 'provider', '');
  name text;
begin
  -- Only Google accounts may join. Local development and tests can also use
  -- email accounts when private.settings.allow_email_auth is true
  -- (set by supabase/seed.sql; never in production).
  if provider <> 'google'
     and not coalesce((select s.allow_email_auth from private.settings s), false) then
    raise exception 'not_invited' using hint = 'Only Google sign-in is allowed.';
  end if;

  select * into invite
  from public.household_invites i
  where i.email = lower(new.email)
    and i.accepted_at is null
  for update;

  if not found then
    raise exception 'not_invited' using hint = 'This email has not been invited.';
  end if;

  name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(new.email, '@', 1)
  );

  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    left(name, 80),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  );

  insert into public.household_members (household_id, user_id, role)
  values (invite.household_id, new.id, invite.role);

  update public.household_invites
  set accepted_at = now(), accepted_by = new.id
  where id = invite.id;

  return new;
end;
$$;

revoke all on function private.handle_new_user() from public;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- Keep at least one admin per household
-- ---------------------------------------------------------------------------

create function private.protect_last_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role = 'admin'
     and (tg_op = 'DELETE' or new.role <> 'admin')
     and not exists (
       select 1 from public.household_members m
       where m.household_id = old.household_id
         and m.role = 'admin'
         and m.user_id <> old.user_id
     )
     -- Allow cascades when the household itself is being deleted.
     and exists (select 1 from public.households h where h.id = old.household_id) then
    raise exception 'last_admin' using hint = 'A household needs at least one admin.';
  end if;
  return coalesce(new, old);
end;
$$;

create trigger household_members_protect_last_admin
  before update or delete on public.household_members
  for each row execute function private.protect_last_admin();

-- Members can only change the role column (never move someone to another household).
create function private.guard_member_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.household_id <> old.household_id or new.user_id <> old.user_id then
    raise exception 'immutable_columns';
  end if;
  return new;
end;
$$;

create trigger household_members_guard_update
  before update on public.household_members
  for each row execute function private.guard_member_update();

-- ---------------------------------------------------------------------------
-- Bootstrap: create a household and its first admin invite.
-- Run once per household from the SQL editor (or seed); not callable via the API.
-- ---------------------------------------------------------------------------

create function private.create_household(household_name text, admin_email text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
begin
  insert into public.households (name) values (household_name) returning id into new_id;
  insert into public.household_invites (household_id, email, role)
  values (new_id, lower(btrim(admin_email)), 'admin');
  return new_id;
end;
$$;

revoke all on function private.create_household(text, text) from public, authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.households enable row level security;
alter table public.profiles enable row level security;
alter table public.household_members enable row level security;
alter table public.household_invites enable row level security;

revoke all on public.households, public.profiles, public.household_members, public.household_invites
  from anon;

-- households
create policy "Members can view their household"
  on public.households for select to authenticated
  using (private.is_household_member(id));

create policy "Admins can rename their household"
  on public.households for update to authenticated
  using (private.is_household_admin(id))
  with check (private.is_household_admin(id));

-- profiles
create policy "People can view their own and household members' profiles"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.shares_household_with(id));

create policy "People can update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- household_members
create policy "Members can view their household's members"
  on public.household_members for select to authenticated
  using (private.is_household_member(household_id));

create policy "Admins can change member roles"
  on public.household_members for update to authenticated
  using (private.is_household_admin(household_id))
  with check (private.is_household_admin(household_id));

create policy "Admins can remove members"
  on public.household_members for delete to authenticated
  using (private.is_household_admin(household_id));

-- household_invites
create policy "Admins can view invites"
  on public.household_invites for select to authenticated
  using (private.is_household_admin(household_id));

create policy "Admins can create invites"
  on public.household_invites for insert to authenticated
  with check (
    private.is_household_admin(household_id)
    and invited_by = (select auth.uid())
    and accepted_at is null
    and accepted_by is null
  );

create policy "Admins can cancel pending invites"
  on public.household_invites for delete to authenticated
  using (private.is_household_admin(household_id) and accepted_at is null);

-- Column-level limits on top of RLS: only these columns are writable by users.
revoke insert, update on public.households from authenticated;
grant update (name) on public.households to authenticated;

revoke insert, update, delete on public.profiles from authenticated;
grant update (display_name, avatar_url) on public.profiles to authenticated;

revoke insert, update on public.household_members from authenticated;
grant update (role) on public.household_members to authenticated;

revoke update on public.household_invites from authenticated;
revoke insert on public.household_invites from authenticated;
grant insert (household_id, email, role, invited_by) on public.household_invites to authenticated;

-- ---------------------------------------------------------------------------
-- Re-joining: an existing account without a household (for example a removed
-- member who was invited again) accepts its pending invite on next sign-in.
-- The email comes from the signed session token, never from the caller.
-- ---------------------------------------------------------------------------

create function public.accept_pending_invite()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  user_email text;
  user_provider text;
  invite public.household_invites%rowtype;
begin
  if uid is null then
    return false;
  end if;
  if exists (select 1 from public.household_members m where m.user_id = uid) then
    return false;
  end if;

  select lower(u.email), coalesce(u.raw_app_meta_data ->> 'provider', '')
  into user_email, user_provider
  from auth.users u where u.id = uid;

  if user_provider <> 'google'
     and not coalesce((select s.allow_email_auth from private.settings s), false) then
    return false;
  end if;

  select * into invite
  from public.household_invites i
  where i.email = user_email and i.accepted_at is null
  for update;
  if not found then
    return false;
  end if;

  insert into public.household_members (household_id, user_id, role)
  values (invite.household_id, uid, invite.role);
  update public.household_invites set accepted_at = now(), accepted_by = uid where id = invite.id;
  return true;
end;
$$;

revoke all on function public.accept_pending_invite() from public, anon;
grant execute on function public.accept_pending_invite() to authenticated;
