-- Shopping list and stores (D15, D20, D25).
begin;
select plan(14);

select tests.create_household('Household A', 'alex@a.test') as hh_a \gset
select tests.invite(:'hh_a', 'sam@a.test');
select tests.create_household('Household B', 'olive@b.test') as hh_b \gset
select tests.create_user('alex@a.test') as alex \gset
select tests.create_user('sam@a.test') as sam \gset
select tests.create_user('olive@b.test') as olive \gset

-- One shopping list per household --------------------------------------------

select tests.act_as(:'alex');
select public.get_shopping_list() as shop_a \gset
select tests.reset_role();

select tests.act_as(:'sam');
select is(public.get_shopping_list(), :'shop_a'::uuid,
  'every member gets the same household shopping list');
select tests.reset_role();

select tests.act_as(:'olive');
select isnt(public.get_shopping_list(), :'shop_a'::uuid,
  'another household gets its own shopping list');
select is((select count(*) from public.lists where id = :'shop_a'), 0::bigint,
  'another household cannot see the shopping list');
select tests.reset_role();

select is((select count(*) from public.lists where household_id = :'hh_a' and kind = 'shopping'),
  1::bigint, 'repeated calls never create a second shopping list');

select tests.act_as(:'alex');
select throws_ok(
  format($$ update public.lists set visibility = 'private' where id = %L $$, :'shop_a'),
  '23514', null, 'the shopping list cannot be made private'
);
select throws_ok(
  format($$ update public.lists set deleted_at = now() where id = %L $$, :'shop_a'),
  'P0001', 'shopping_list_locked', 'the shopping list cannot be moved to the trash'
);
select throws_ok(
  format($$ insert into public.lists (household_id, owner_id, kind, name, visibility) values (%L, %L, 'shopping', 'Second', 'shared') $$, :'hh_a', :'alex'),
  '23505', null, 'a household cannot have two shopping lists'
);
select tests.reset_role();

-- Stores ---------------------------------------------------------------------

select tests.act_as(:'sam');
insert into public.stores (household_id, name) values (:'hh_a', 'Costco') returning id as costco \gset
select throws_ok(
  format($$ insert into public.stores (household_id, name) values (%L, ' costco ') $$, :'hh_a'),
  '23505', null, 'store names are unique per household, ignoring case and spaces'
);
insert into public.list_items (list_id, name, store_id, created_by)
values (:'shop_a', 'paper towels', :'costco', :'sam') returning id as towels \gset
select tests.reset_role();

select tests.act_as(:'olive');
insert into public.stores (household_id, name) values (:'hh_b', 'Farm stand') returning id as farm \gset
select is((select count(*) from public.stores where household_id = :'hh_a'), 0::bigint,
  'another household cannot see the stores');
select throws_ok(
  format($$ insert into public.stores (household_id, name) values (%L, 'Sneaky') $$, :'hh_a'),
  '42501', null, 'nobody can add a store to another household'
);
select tests.reset_role();

select tests.act_as(:'alex');
select throws_ok(
  format($$ update public.list_items set store_id = %L where id = %L $$, :'farm', :'towels'),
  'P0001', 'store_not_in_household', 'items cannot be tagged with another household''s store'
);
delete from public.stores where id = :'costco';
select tests.reset_role();
select is((select store_id from public.list_items where id = :'towels'), null::uuid,
  'removing a store clears the tag but keeps the item');

select tests.act_as_anon();
select throws_ok($$ select * from public.stores $$, '42501', null, 'anon cannot read stores');
select tests.reset_role();

-- Live updates ---------------------------------------------------------------

select ok(
  exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'list_items'),
  'list items are published for live updates'
);

select * from finish();
rollback;
