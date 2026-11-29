-- Recipe privacy, editing, ratings and photos (docs/security.md, D2, D11, D41).
begin;
select plan(27);

select tests.create_household('Household A', 'alex@a.test') as hh_a \gset
select tests.invite(:'hh_a', 'sam@a.test');
select tests.create_household('Household B', 'olive@b.test') as hh_b \gset
select tests.create_user('alex@a.test') as alex \gset
select tests.create_user('sam@a.test') as sam \gset
select tests.create_user('olive@b.test') as olive \gset

-- Sam: a private recipe and a shared one, saved with ingredients.
select tests.act_as(:'sam');
select public.save_recipe(
  '{"title": "Secret sauce", "visibility": "private", "steps": ["Mix"]}',
  '[{"name": "garlic", "quantity": 2, "unit": "cloves", "original_text": "2 cloves garlic"}]'
) as secret \gset
select public.save_recipe(
  '{"title": "Chili", "servings": 4, "tags": ["dinner"]}',
  '[{"name": "beans", "original_text": "1 can beans"}, {"name": "beef", "original_text": "1 lb beef"}]'
) as chili \gset
insert into public.recipe_ratings (recipe_id, user_id, stars) values (:'secret', :'sam', 5);
select tests.reset_role();

select is((select count(*) from public.recipe_ingredients where recipe_id = :'chili'), 2::bigint,
  'saving a recipe stores its ingredients in order');
select is((select visibility::text from public.recipes where id = :'chili'), 'shared',
  'recipes are shared unless chosen otherwise (D12)');

-- Signed-out visitors ------------------------------------------------------

select tests.act_as_anon();
select throws_ok($$ select * from public.recipes $$, '42501', null, 'anon cannot read recipes');
select throws_ok($$ select * from public.recipe_ingredients $$, '42501', null, 'anon cannot read ingredients');
select tests.reset_role();

-- Private recipes: invisible to everyone else, admins included -------------

select tests.act_as(:'alex');
select is((select count(*) from public.recipes where id = :'secret'), 0::bigint,
  'an admin cannot see a member''s private recipe');
select is((select count(*) from public.recipe_ingredients where recipe_id = :'secret'), 0::bigint,
  'an admin cannot see a private recipe''s ingredients');
select is((select count(*) from public.recipe_ratings where recipe_id = :'secret'), 0::bigint,
  'an admin cannot see ratings on a private recipe');
select throws_ok(
  format($$ select public.save_recipe('{"id": "%s", "title": "Hacked"}', '[]') $$, :'secret'),
  'P0001', 'not_allowed', 'an admin cannot edit a private recipe'
);
select throws_ok(
  format($$ insert into public.recipe_ratings (recipe_id, user_id, stars) values (%L, %L, 1) $$, :'secret', :'alex'),
  '42501', null, 'an admin cannot rate a private recipe'
);
update public.recipes set title = 'Hacked' where id = :'secret';
delete from public.recipe_ingredients where recipe_id = :'secret';
select tests.reset_role();
select is((select title from public.recipes where id = :'secret'), 'Secret sauce',
  'an admin cannot rename a private recipe');
select is((select count(*) from public.recipe_ingredients where recipe_id = :'secret'), 1::bigint,
  'an admin cannot delete a private recipe''s ingredients');

-- Another household --------------------------------------------------------

select tests.act_as(:'olive');
select is((select count(*) from public.recipes where household_id = :'hh_a'), 0::bigint,
  'another household sees none of the recipes');
select is((select count(*) from public.recipe_ingredients where recipe_id = :'chili'), 0::bigint,
  'another household sees none of the shared ingredients');
select tests.reset_role();

-- Shared recipes: members edit, owner controls visibility --------------------

select tests.act_as(:'alex');
select lives_ok(
  format($$ select public.save_recipe('{"id": "%s", "title": "Chili con carne", "servings": 6}', '[{"name": "beans", "original_text": "2 cans beans"}]') $$, :'chili'),
  'members can edit a shared recipe'
);
select is((select count(*) from public.recipe_ingredients where recipe_id = :'chili'), 1::bigint,
  'editing replaces the ingredients');
select throws_ok(
  format($$ update public.recipes set visibility = 'private' where id = %L $$, :'chili'),
  'P0001', 'not_owner', 'only the owner changes who can see a recipe'
);
select lives_ok(
  format($$ insert into public.recipe_ratings (recipe_id, user_id, stars) values (%L, %L, 4) $$, :'chili', :'alex'),
  'members rate shared recipes'
);
select throws_ok(
  format($$ insert into public.recipe_ratings (recipe_id, user_id, stars) values (%L, %L, 1) $$, :'chili', :'sam'),
  '42501', null, 'nobody can rate on someone else''s behalf'
);
select throws_ok(
  format($$ insert into public.recipes (household_id, owner_id, title) values (%L, %L, 'x') $$, :'hh_a', :'sam'),
  '42501', null, 'nobody can create a recipe owned by someone else'
);
select tests.reset_role();

select tests.act_as(:'sam');
select is((select stars from public.recipe_ratings where recipe_id = :'chili' and user_id = :'alex'), 4::smallint,
  'household members see each other''s ratings on shared recipes');
update public.recipe_ratings set stars = 1 where recipe_id = :'chili' and user_id = :'alex';
select tests.reset_role();
select is((select stars from public.recipe_ratings where recipe_id = :'chili' and user_id = :'alex'), 4::smallint,
  'nobody can change someone else''s rating');

-- Trash ----------------------------------------------------------------------

select tests.act_as(:'alex');
select lives_ok(
  format($$ update public.recipes set deleted_at = now() where id = %L $$, :'chili'),
  'an admin can move a member''s shared recipe to the trash'
);
select throws_ok(
  format($$ select public.save_recipe('{"id": "%s", "title": "x"}', '[]') $$, :'chili'),
  'P0001', 'not_allowed', 'a trashed recipe cannot be edited'
);
select tests.reset_role();

-- Photos -----------------------------------------------------------------------

select tests.act_as(:'alex');
select throws_ok(
  format($$ insert into storage.objects (bucket_id, name) values ('recipe-photos', '%s/%s/x.jpg') $$, :'hh_a', :'secret'),
  '42501', null, 'an admin cannot add a photo to a private recipe'
);
select tests.reset_role();

insert into storage.objects (bucket_id, name) values ('recipe-photos', :'hh_a' || '/' || :'secret' || '/photo.jpg');
select tests.act_as(:'alex');
select is((select count(*) from storage.objects where name like '%' || :'secret' || '%'), 0::bigint,
  'an admin cannot see a private recipe''s photo');
select tests.reset_role();
select tests.act_as(:'sam');
select is((select count(*) from storage.objects where name like '%' || :'secret' || '%'), 1::bigint,
  'the owner can see their private recipe''s photo');
select tests.reset_role();

-- Purge ----------------------------------------------------------------------

update public.recipes set deleted_at = now() - interval '31 days' where id = :'chili';
select private.purge_trash();
select is((select count(*) from public.recipes where id = :'chili'), 0::bigint,
  'recipes in the trash for over 30 days are purged');

select * from finish();
rollback;
