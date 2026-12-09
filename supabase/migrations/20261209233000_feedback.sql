-- Feedback (D74): ideas, fixes and requests from the household, shared with
-- everyone in it. Anyone adds and edits their own; only admins change status.
-- And "What's new" (D75): the last update note each person has seen.

create type public.feedback_kind as enum ('request', 'fix', 'feedback');
create type public.feedback_status as enum ('new', 'planned', 'done', 'declined');

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  kind public.feedback_kind not null,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  status public.feedback_status not null default 'new',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index feedback_household_idx on public.feedback (household_id, created_at desc);

-- Authors change what they wrote; admins change the status.
create function private.guard_feedback()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status
     and not private.is_household_admin(old.household_id) then
    raise exception 'admins_only' using hint = 'Only admins change the status.';
  end if;
  if (new.body is distinct from old.body or new.kind is distinct from old.kind)
     and old.created_by is distinct from (select auth.uid()) then
    raise exception 'authors_only' using hint = 'Only the author edits feedback.';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger feedback_guard
  before update on public.feedback
  for each row execute function private.guard_feedback();

alter table public.feedback enable row level security;
revoke all on public.feedback from anon;

create policy "Members see their household's feedback"
  on public.feedback for select to authenticated
  using (private.is_household_member(household_id));

create policy "Members send feedback"
  on public.feedback for insert to authenticated
  with check (private.is_household_member(household_id) and created_by = (select auth.uid()));

create policy "Authors and admins change feedback"
  on public.feedback for update to authenticated
  using (
    private.is_household_member(household_id)
    and (created_by = (select auth.uid()) or private.is_household_admin(household_id))
  )
  with check (private.is_household_member(household_id));

create policy "Authors and admins delete feedback"
  on public.feedback for delete to authenticated
  using (
    private.is_household_member(household_id)
    and (created_by = (select auth.uid()) or private.is_household_admin(household_id))
  );

revoke insert, update on public.feedback from authenticated;
grant insert (household_id, kind, body, created_by) on public.feedback to authenticated;
grant update (kind, body, status) on public.feedback to authenticated;

-- What's new: the id of the newest update note this person has dismissed.
alter table public.profiles
  add column last_seen_update text check (last_seen_update is null or char_length(last_seen_update) <= 40);
grant update (last_seen_update) on public.profiles to authenticated;
