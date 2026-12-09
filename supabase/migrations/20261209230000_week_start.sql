-- The household chooses which day its meal plan week starts on (D73).
-- 0 = Sunday … 6 = Saturday, like JavaScript's getDay(). Sunday stays the default (D29).
alter table public.households
  add column week_starts_on smallint not null default 0
  check (week_starts_on between 0 and 6);

-- Admins could already rename the household; they may now set this too.
-- The existing "Admins can rename their household" policy limits it to admins.
grant update (week_starts_on) on public.households to authenticated;
