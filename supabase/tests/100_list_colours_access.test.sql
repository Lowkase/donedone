-- List colours (D79): follow the list's own edit rules.
begin;
select plan(5);

select tests.create_household('Household A', 'alex@a.test') as hh_a \gset
select tests.invite(:'hh_a', 'sam@a.test');
select tests.create_household('Household B', 'olive@b.test') as hh_b \gset
select tests.create_user('alex@a.test') as alex \gset
select tests.create_user('sam@a.test') as sam \gset
select tests.create_user('olive@b.test') as olive \gset

select tests.act_as(:'alex');
insert into public.lists (household_id, owner_id, kind, name, visibility)
  values (:'hh_a', :'alex', 'checklist', 'Chores', 'shared') returning id as shared_list \gset
insert into public.lists (household_id, owner_id, kind, name, visibility)
  values (:'hh_a', :'alex', 'checklist', 'Gifts', 'private') returning id as private_list \gset
select throws_ok(
  format($$ update public.lists set color = 'magenta' where id = %L $$, :'shared_list'),
  '22P02', null, 'only the set colours are allowed'
);
select tests.reset_role();

select tests.act_as(:'sam');
update public.lists set color = 'yellow' where id = :'shared_list';
update public.lists set color = 'pink' where id = :'private_list';
select tests.reset_role();
select is((select color::text from public.lists where id = :'shared_list'), 'yellow',
  'household members colour a shared list');
select is((select color from public.lists where id = :'private_list'), null,
  'nobody else can colour a private list');

select tests.act_as(:'olive');
update public.lists set color = 'grey' where id = :'shared_list';
select tests.reset_role();
select is((select color::text from public.lists where id = :'shared_list'), 'yellow',
  'another household cannot change it');

select is((select color from public.lists where id = :'private_list'), null,
  'lists start without a colour');

select * from finish();
