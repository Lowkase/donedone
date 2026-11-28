-- Test helpers, shared by the other test files (they run in name order).
-- Committed to the local/CI test database only; never part of a migration.

create extension if not exists pgtap with schema extensions;

create schema if not exists tests;
grant usage on schema tests to anon, authenticated;

-- Creates an auth user the way Google sign-in would. The invite trigger runs,
-- so the email must have a pending invite (or the call raises not_invited).
create or replace function tests.create_user(email text, provider text default 'google')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid := gen_random_uuid();
begin
  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  ) values (
    new_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
    email, '', now(),
    jsonb_build_object('provider', provider, 'providers', jsonb_build_array(provider)),
    jsonb_build_object('full_name', split_part(email, '@', 1)),
    now(), now()
  );
  return new_id;
end;
$$;

-- Creates a household with an admin invite and returns its id.
create or replace function tests.create_household(name text, admin_email text)
returns uuid
language sql
security definer
set search_path = ''
as $$ select private.create_household(name, admin_email); $$;

-- Adds a pending invite (bypassing RLS).
create or replace function tests.invite(household uuid, email text, role public.household_role default 'member')
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.household_invites (household_id, email, role) values (household, email, role);
$$;

-- Act as a signed-in user for the rest of the transaction.
create or replace function tests.act_as(user_id uuid)
returns void
language plpgsql
as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', user_id, 'role', 'authenticated')::text,
    true
  );
end;
$$;

-- Act as a signed-out visitor.
create or replace function tests.act_as_anon()
returns void
language plpgsql
as $$
begin
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
end;
$$;

-- Return to the test runner's own role.
create or replace function tests.reset_role()
returns void
language plpgsql
as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
end;
$$;

grant execute on all functions in schema tests to anon, authenticated;

select plan(1);
select has_function('tests', 'create_user', array['text', 'text'], 'test helpers are installed');
select * from finish();
