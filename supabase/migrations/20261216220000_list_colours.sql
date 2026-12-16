-- Lists can have a light sticky-note colour from a fixed set (D79). No colour
-- (null) is plain white. Anyone who can edit the list can change it, like its name.
create type public.list_color as enum ('yellow', 'orange', 'pink', 'purple', 'blue', 'green', 'teal', 'grey');
alter table public.lists add column color public.list_color;
grant update (color) on public.lists to authenticated;
