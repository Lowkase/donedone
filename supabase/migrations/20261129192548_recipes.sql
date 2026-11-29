-- Recipes (phase 4): recipes, ingredients, ratings and photos.
-- Same privacy model as lists (docs/security.md): private recipes and their
-- ingredients, ratings and photos are visible to their owner only, admins included.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  visibility public.visibility not null default 'shared',
  title text not null check (char_length(btrim(title)) between 1 and 150),
  description text check (description is null or char_length(description) <= 2000),
  servings integer check (servings is null or servings between 1 and 100),
  prep_minutes integer check (prep_minutes is null or prep_minutes between 0 and 2880),
  cook_minutes integer check (cook_minutes is null or cook_minutes between 0 and 2880),
  steps text[] not null default '{}' check (cardinality(steps) <= 100),
  tags text[] not null default '{}' check (cardinality(tags) <= 20),
  source_url text check (source_url is null or (source_url ~* '^https?://' and char_length(source_url) <= 2000)),
  photo_path text check (photo_path is null or char_length(photo_path) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by uuid references public.profiles (id) on delete set null
);

create index recipes_household_idx on public.recipes (household_id);
create index recipes_owner_idx on public.recipes (owner_id);

create table public.recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  position integer not null default 0,
  section text check (section is null or char_length(section) <= 80),
  quantity numeric check (quantity is null or quantity > 0),
  unit text check (unit is null or char_length(unit) <= 30),
  name text not null check (char_length(btrim(name)) between 1 and 200),
  note text check (note is null or char_length(note) <= 200),
  original_text text not null check (char_length(original_text) <= 300)
);

create index recipe_ingredients_recipe_idx on public.recipe_ingredients (recipe_id, position);

create table public.recipe_ratings (
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  stars smallint not null check (stars between 1 and 5),
  updated_at timestamptz not null default now(),
  primary key (recipe_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create function private.can_access_recipe(target_recipe uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.recipes r
    where r.id = target_recipe
      and private.is_household_member(r.household_id)
      and (r.visibility = 'shared' or r.owner_id = (select auth.uid()))
  );
$$;

create function private.can_edit_recipe(target_recipe uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.recipes r
    where r.id = target_recipe
      and r.deleted_at is null
      and private.is_household_member(r.household_id)
      and (r.visibility = 'shared' or r.owner_id = (select auth.uid()))
  );
$$;

-- Photos live at {household_id}/{recipe_id}/{file}; null if the path is malformed.
create function private.recipe_id_from_path(object_name text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  return (string_to_array(object_name, '/'))[2]::uuid;
exception when others then
  return null;
end;
$$;

revoke all on function private.can_access_recipe(uuid) from public;
revoke all on function private.can_edit_recipe(uuid) from public;
revoke all on function private.recipe_id_from_path(text) from public;
grant execute on function private.can_access_recipe(uuid) to authenticated;
grant execute on function private.can_edit_recipe(uuid) to authenticated;
grant execute on function private.recipe_id_from_path(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Guards
-- ---------------------------------------------------------------------------

create function private.guard_recipe_update()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if new.id <> old.id or new.household_id <> old.household_id
     or new.owner_id <> old.owner_id or new.created_at <> old.created_at then
    raise exception 'immutable_columns';
  end if;

  if uid is not null then
    if new.visibility <> old.visibility and old.owner_id <> uid then
      raise exception 'not_owner' using hint = 'Only the owner can change who sees a recipe.';
    end if;
    if new.deleted_at is distinct from old.deleted_at then
      if old.owner_id <> uid
         and not (old.visibility = 'shared' and private.is_household_admin(old.household_id)) then
        raise exception 'not_allowed' using hint = 'Only the owner or an admin can delete a shared recipe.';
      end if;
      new.deleted_by := case when new.deleted_at is null then null else uid end;
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

create trigger recipes_guard_update
  before update on public.recipes
  for each row execute function private.guard_recipe_update();

create function private.touch_rating()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger recipe_ratings_touch
  before update on public.recipe_ratings
  for each row execute function private.touch_rating();

-- ---------------------------------------------------------------------------
-- Save a recipe and its ingredients in one step (runs as the caller, so RLS applies)
-- ---------------------------------------------------------------------------

create function public.save_recipe(recipe jsonb, ingredients jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  hid uuid;
  rid uuid := nullif(recipe ->> 'id', '')::uuid;
  fields record;
begin
  select * into fields from jsonb_to_record(recipe) as x (
    title text, description text, servings integer, prep_minutes integer,
    cook_minutes integer, steps text[], tags text[], source_url text, visibility public.visibility
  );

  if rid is null then
    select m.household_id into hid from public.household_members m where m.user_id = uid;
    insert into public.recipes (
      household_id, owner_id, visibility, title, description, servings,
      prep_minutes, cook_minutes, steps, tags, source_url
    ) values (
      hid, uid, coalesce(fields.visibility, 'shared'), fields.title, fields.description,
      fields.servings, fields.prep_minutes, fields.cook_minutes,
      coalesce(fields.steps, '{}'), coalesce(fields.tags, '{}'), fields.source_url
    )
    returning id into rid;
  else
    if not private.can_edit_recipe(rid) then
      raise exception 'not_allowed';
    end if;
    update public.recipes set
      title = fields.title,
      description = fields.description,
      servings = fields.servings,
      prep_minutes = fields.prep_minutes,
      cook_minutes = fields.cook_minutes,
      steps = coalesce(fields.steps, '{}'),
      tags = coalesce(fields.tags, '{}'),
      source_url = fields.source_url
    where id = rid;
    delete from public.recipe_ingredients where recipe_id = rid;
  end if;

  insert into public.recipe_ingredients (
    recipe_id, position, section, quantity, unit, name, note, original_text
  )
  select rid, i.ord, i.item ->> 'section', (i.item ->> 'quantity')::numeric, i.item ->> 'unit',
         i.item ->> 'name', i.item ->> 'note', coalesce(i.item ->> 'original_text', i.item ->> 'name')
  from jsonb_array_elements(coalesce(ingredients, '[]')) with ordinality as i (item, ord);

  return rid;
end;
$$;

revoke all on function public.save_recipe(jsonb, jsonb) from public, anon;
grant execute on function public.save_recipe(jsonb, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- Trash purge covers recipes too (photos are removed by the app when it deletes)
-- ---------------------------------------------------------------------------

create or replace function private.purge_trash()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.lists where deleted_at < now() - interval '30 days';
  delete from public.recipes where deleted_at < now() - interval '30 days';
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.recipes enable row level security;
alter table public.recipe_ingredients enable row level security;
alter table public.recipe_ratings enable row level security;

revoke all on public.recipes, public.recipe_ingredients, public.recipe_ratings from anon;

create policy "Owners see their recipes; members see shared recipes"
  on public.recipes for select to authenticated
  using (
    private.is_household_member(household_id)
    and (visibility = 'shared' or owner_id = (select auth.uid()))
  );

create policy "Members create their own recipes"
  on public.recipes for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and private.is_household_member(household_id)
    and deleted_at is null
  );

create policy "Owners edit their recipes; members edit shared recipes"
  on public.recipes for update to authenticated
  using (
    private.is_household_member(household_id)
    and (visibility = 'shared' or owner_id = (select auth.uid()))
  )
  with check (
    private.is_household_member(household_id)
    and (visibility = 'shared' or owner_id = (select auth.uid()))
  );

create policy "Owners, or admins for shared recipes, permanently delete trashed recipes"
  on public.recipes for delete to authenticated
  using (
    deleted_at is not null
    and private.is_household_member(household_id)
    and (
      owner_id = (select auth.uid())
      or (visibility = 'shared' and private.is_household_admin(household_id))
    )
  );

create policy "Ingredients are visible with their recipe"
  on public.recipe_ingredients for select to authenticated
  using (private.can_access_recipe(recipe_id));

create policy "Ingredients are added to editable recipes"
  on public.recipe_ingredients for insert to authenticated
  with check (private.can_edit_recipe(recipe_id));

create policy "Ingredients are removed from editable recipes"
  on public.recipe_ingredients for delete to authenticated
  using (private.can_edit_recipe(recipe_id));

create policy "Ratings are visible with their recipe"
  on public.recipe_ratings for select to authenticated
  using (private.can_access_recipe(recipe_id));

create policy "People rate recipes they can see"
  on public.recipe_ratings for insert to authenticated
  with check (user_id = (select auth.uid()) and private.can_edit_recipe(recipe_id));

create policy "People change their own ratings"
  on public.recipe_ratings for update to authenticated
  using (user_id = (select auth.uid()) and private.can_edit_recipe(recipe_id))
  with check (user_id = (select auth.uid()) and private.can_edit_recipe(recipe_id));

create policy "People remove their own ratings"
  on public.recipe_ratings for delete to authenticated
  using (user_id = (select auth.uid()));

-- Column-level limits on top of RLS.
revoke insert, update on public.recipes from authenticated;
grant insert (household_id, owner_id, visibility, title, description, servings, prep_minutes,
  cook_minutes, steps, tags, source_url, photo_path) on public.recipes to authenticated;
grant update (visibility, title, description, servings, prep_minutes, cook_minutes, steps, tags,
  source_url, photo_path, deleted_at) on public.recipes to authenticated;

revoke update on public.recipe_ingredients from authenticated;

revoke insert, update on public.recipe_ratings from authenticated;
grant insert (recipe_id, user_id, stars) on public.recipe_ratings to authenticated;
grant update (stars) on public.recipe_ratings to authenticated;

-- ---------------------------------------------------------------------------
-- Photo storage: private bucket; access follows the recipe
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('recipe-photos', 'recipe-photos', false, 5242880, array['image/jpeg', 'image/webp', 'image/png'])
on conflict (id) do nothing;

create policy "Recipe photos are visible with their recipe"
  on storage.objects for select to authenticated
  using (bucket_id = 'recipe-photos' and private.can_access_recipe(private.recipe_id_from_path(name)));

create policy "Recipe photos are added to editable recipes"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'recipe-photos'
    and private.can_edit_recipe(private.recipe_id_from_path(name))
    and (string_to_array(name, '/'))[1] = (
      select r.household_id::text from public.recipes r
      where r.id = private.recipe_id_from_path(name)
    )
  );

create policy "Recipe photos are removed from recipes people can see"
  on storage.objects for delete to authenticated
  using (bucket_id = 'recipe-photos' and private.can_access_recipe(private.recipe_id_from_path(name)));
