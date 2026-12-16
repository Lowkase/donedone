-- Expanded pinned lists (D78): personal, like the pins themselves.
begin;
select plan(3);

select tests.create_household('Household A', 'alex@a.test') as hh_a \gset
select tests.invite(:'hh_a', 'sam@a.test');
select tests.create_user('alex@a.test') as alex \gset
select tests.create_user('sam@a.test') as sam \gset

select tests.act_as(:'alex');
insert into public.lists (household_id, owner_id, kind, name, visibility)
  values (:'hh_a', :'alex', 'checklist', 'Chores', 'shared') returning id as chores \gset
insert into public.list_pins (user_id, list_id) values (:'alex', :'chores');
select tests.reset_role();
select tests.act_as(:'sam');
insert into public.list_pins (user_id, list_id) values (:'sam', :'chores');
select tests.reset_role();

select is((select expanded from public.list_pins where user_id = :'alex'), false,
  'pinned lists start collapsed');

select tests.act_as(:'alex');
update public.list_pins set expanded = true where list_id = :'chores';
select tests.reset_role();
select is((select expanded from public.list_pins where user_id = :'alex'), true,
  'people expand their own pinned lists');
select is((select expanded from public.list_pins where user_id = :'sam'), false,
  'expanding is personal: other people''s pins stay as they were');

select * from finish();
