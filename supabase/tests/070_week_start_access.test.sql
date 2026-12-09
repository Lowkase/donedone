-- First day of the meal plan week (D73): admins set it, members only read it.
begin;
select plan(5);

select tests.create_household('Household A', 'alex@a.test') as hh_a \gset
select tests.invite(:'hh_a', 'sam@a.test');
select tests.create_user('alex@a.test') as alex \gset
select tests.create_user('sam@a.test') as sam \gset

select is((select week_starts_on from public.households where id = :'hh_a'), 0::smallint,
  'weeks start on Sunday by default');

select tests.act_as(:'alex');
update public.households set week_starts_on = 1 where id = :'hh_a';
select is((select week_starts_on from public.households where id = :'hh_a'), 1::smallint,
  'an admin can change the first day');
select throws_ok(
  format($$ update public.households set week_starts_on = 7 where id = %L $$, :'hh_a'),
  '23514', null, 'only days 0 to 6 are allowed'
);
select tests.reset_role();

select tests.act_as(:'sam');
select is((select week_starts_on from public.households where id = :'hh_a'), 1::smallint,
  'members see the first day');
update public.households set week_starts_on = 3 where id = :'hh_a';
select tests.reset_role();
select is((select week_starts_on from public.households where id = :'hh_a'), 1::smallint,
  'a member cannot change the first day');

select * from finish();
