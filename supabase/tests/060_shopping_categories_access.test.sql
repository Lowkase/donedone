-- Remembered shopping categories (D72): shared within a household, invisible
-- to other households.
begin;
select plan(8);

select tests.create_household('Household A', 'alex@a.test') as hh_a \gset
select tests.invite(:'hh_a', 'sam@a.test');
select tests.create_household('Household B', 'olive@b.test') as hh_b \gset
select tests.create_user('alex@a.test') as alex \gset
select tests.create_user('sam@a.test') as sam \gset
select tests.create_user('olive@b.test') as olive \gset

select tests.act_as(:'alex');
select lives_ok(
  format($$ insert into public.shopping_categories (household_id, item_key, category) values (%L, 'chip', 'snacks') $$, :'hh_a'),
  'a member can remember a category for the household'
);
select throws_ok(
  format($$ insert into public.shopping_categories (household_id, item_key, category) values (%L, 'chip', 'pantry') $$, :'hh_a'),
  '23505', null, 'one category per item name per household'
);
select throws_ok(
  format($$ insert into public.shopping_categories (household_id, item_key, category) values (%L, 'cake', 'sweets') $$, :'hh_a'),
  '22P02', null, 'only the known categories are allowed'
);
select tests.reset_role();

select tests.act_as(:'sam');
select is((select category::text from public.shopping_categories where household_id = :'hh_a' and item_key = 'chip'),
  'snacks', 'other members of the household see it');
update public.shopping_categories set category = 'pantry', updated_at = now()
  where household_id = :'hh_a' and item_key = 'chip';
select is((select category::text from public.shopping_categories where household_id = :'hh_a' and item_key = 'chip'),
  'pantry', 'other members of the household can change it');
select tests.reset_role();

select tests.act_as(:'olive');
select is((select count(*) from public.shopping_categories where household_id = :'hh_a'), 0::bigint,
  'another household cannot see the categories');
select throws_ok(
  format($$ insert into public.shopping_categories (household_id, item_key, category) values (%L, 'egg', 'dairy') $$, :'hh_a'),
  '42501', null, 'nobody can add categories to another household'
);
update public.shopping_categories set category = 'other' where household_id = :'hh_a';
select tests.reset_role();

select is((select category::text from public.shopping_categories where household_id = :'hh_a' and item_key = 'chip'),
  'pantry', 'another household cannot change the categories');

select * from finish();
rollback;
