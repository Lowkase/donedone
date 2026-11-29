-- Meal plan (D21, D35): shared with the household, never pointing at private recipes.
begin;
select plan(12);

select tests.create_household('Household A', 'alex@a.test') as hh_a \gset
select tests.invite(:'hh_a', 'sam@a.test');
select tests.create_household('Household B', 'olive@b.test') as hh_b \gset
select tests.create_user('alex@a.test') as alex \gset
select tests.create_user('sam@a.test') as sam \gset
select tests.create_user('olive@b.test') as olive \gset

select tests.act_as(:'sam');
select public.save_recipe('{"title": "Chili"}', '[]') as chili \gset
select public.save_recipe('{"title": "Secret curry", "visibility": "private"}', '[]') as secret \gset
select tests.reset_role();
select tests.act_as(:'olive');
select public.save_recipe('{"title": "Their stew"}', '[]') as stew \gset
select tests.reset_role();

-- Members plan dinners --------------------------------------------------------

select tests.act_as(:'alex');
select lives_ok(
  format($$ insert into public.meal_plan_entries (household_id, date, recipe_id, title, created_by) values (%L, '2026-11-29', %L, 'Chili', %L) $$, :'hh_a', :'chili', :'alex'),
  'a member can plan a shared recipe'
);
select lives_ok(
  format($$ insert into public.meal_plan_entries (household_id, date, title, created_by) values (%L, '2026-11-30', 'Leftovers', %L) $$, :'hh_a', :'alex'),
  'a member can plan a dinner without a recipe'
);
select throws_ok(
  format($$ insert into public.meal_plan_entries (household_id, date, title, created_by) values (%L, '2026-11-29', 'Pizza', %L) $$, :'hh_a', :'alex'),
  '23505', null, 'there is one dinner per day'
);
select throws_ok(
  format($$ insert into public.meal_plan_entries (household_id, date, title, created_by) values (%L, '2026-12-01', 'Pizza', %L) $$, :'hh_a', :'sam'),
  '42501', null, 'nobody can plan as someone else'
);
select tests.reset_role();

select tests.act_as(:'sam');
select throws_ok(
  format($$ insert into public.meal_plan_entries (household_id, date, recipe_id, title, created_by) values (%L, '2026-12-01', %L, 'Secret curry', %L) $$, :'hh_a', :'secret', :'sam'),
  'P0001', 'recipe_not_shared', 'even the owner cannot put a private recipe on the shared plan'
);
select throws_ok(
  format($$ insert into public.meal_plan_entries (household_id, date, recipe_id, title, created_by) values (%L, '2026-12-01', %L, 'Their stew', %L) $$, :'hh_a', :'stew', :'sam'),
  'P0001', 'recipe_not_shared', 'another household''s recipe cannot be planned'
);
select is((select count(*) from public.meal_plan_entries where household_id = :'hh_a'), 2::bigint,
  'every member sees the household''s plan');
update public.meal_plan_entries set title = 'Tacos', recipe_id = null where date = '2026-11-30' and household_id = :'hh_a';
select is((select title from public.meal_plan_entries where date = '2026-11-30' and household_id = :'hh_a'), 'Tacos',
  'any member can change a planned dinner');
select throws_ok(
  format($$ update public.meal_plan_entries set date = '2026-12-05' where household_id = %L and date = '2026-11-30' $$, :'hh_a'),
  '42501', null, 'a dinner cannot be moved to another day by editing its date'
);
select tests.reset_role();

-- Another household ------------------------------------------------------------

select tests.act_as(:'olive');
select is((select count(*) from public.meal_plan_entries where household_id = :'hh_a'), 0::bigint,
  'another household sees none of the plan');
select throws_ok(
  format($$ insert into public.meal_plan_entries (household_id, date, title, created_by) values (%L, '2026-12-02', 'x', %L) $$, :'hh_a', :'olive'),
  '42501', null, 'nobody can plan dinners for another household'
);
select tests.reset_role();

select tests.act_as_anon();
select throws_ok($$ select * from public.meal_plan_entries $$, '42501', null, 'anon cannot read the plan');
select tests.reset_role();

select * from finish();
rollback;
