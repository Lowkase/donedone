-- Pinned lists on Home show every open item when expanded (D78). The choice
-- belongs to the person who pinned the list, like the pin's position.
alter table public.list_pins add column expanded boolean not null default false;
grant update (expanded) on public.list_pins to authenticated;
