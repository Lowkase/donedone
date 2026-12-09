-- Feedback (D74): shared in the household, authors edit, admins set status.
begin;
select plan(13);

select tests.create_household('Household A', 'alex@a.test') as hh_a \gset
select tests.invite(:'hh_a', 'sam@a.test');
select tests.invite(:'hh_a', 'kim@a.test');
select tests.create_household('Household B', 'olive@b.test') as hh_b \gset
select tests.create_user('alex@a.test') as alex \gset
select tests.create_user('sam@a.test') as sam \gset
select tests.create_user('kim@a.test') as kim \gset
select tests.create_user('olive@b.test') as olive \gset

select tests.act_as(:'sam');
select lives_ok(
  format($$ insert into public.feedback (household_id, kind, body, created_by) values (%L, 'request', 'Dark mode', %L) $$, :'hh_a', :'sam'),
  'a member sends feedback'
);
select throws_ok(
  format($$ insert into public.feedback (household_id, kind, body, created_by) values (%L, 'fix', 'x', %L) $$, :'hh_a', :'kim'),
  '42501', null, 'nobody sends feedback as someone else'
);
select throws_ok(
  format($$ insert into public.feedback (household_id, kind, body, created_by, status) values (%L, 'fix', 'x', %L, 'done') $$, :'hh_a', :'sam'),
  '42501', null, 'new feedback cannot set its own status'
);
update public.feedback set body = 'Dark mode, please' where household_id = :'hh_a';
select is((select body from public.feedback where household_id = :'hh_a'), 'Dark mode, please',
  'the author edits their feedback');
select throws_ok(
  format($$ update public.feedback set status = 'done' where household_id = %L $$, :'hh_a'),
  'P0001', 'admins_only', 'the author cannot change the status'
);
select tests.reset_role();

select tests.act_as(:'kim');
select is((select count(*) from public.feedback where household_id = :'hh_a'), 1::bigint,
  'everyone in the household sees it');
update public.feedback set body = 'changed' where household_id = :'hh_a';
delete from public.feedback where household_id = :'hh_a';
select tests.reset_role();
select is((select body from public.feedback where household_id = :'hh_a'), 'Dark mode, please',
  'other members cannot edit or delete it');

select tests.act_as(:'alex');
update public.feedback set status = 'planned' where household_id = :'hh_a';
select is((select status::text from public.feedback where household_id = :'hh_a'), 'planned',
  'an admin changes the status');
select throws_ok(
  format($$ update public.feedback set body = 'admin edit' where household_id = %L $$, :'hh_a'),
  'P0001', 'authors_only', 'an admin cannot rewrite someone else''s words'
);
select tests.reset_role();

select tests.act_as(:'olive');
select is((select count(*) from public.feedback where household_id = :'hh_a'), 0::bigint,
  'another household cannot see it');
select throws_ok(
  format($$ insert into public.feedback (household_id, kind, body, created_by) values (%L, 'fix', 'x', %L) $$, :'hh_a', :'olive'),
  '42501', null, 'another household cannot add to it'
);
select tests.reset_role();

select tests.act_as(:'sam');
update public.profiles set last_seen_update = '2026-12-09' where id = :'sam';
update public.profiles set last_seen_update = 'nope' where id = :'kim';
select tests.reset_role();
select is((select last_seen_update from public.profiles where id = :'sam'), '2026-12-09',
  'people record which update they have seen');
select is((select last_seen_update from public.profiles where id = :'kim'), null,
  'nobody records it for someone else');

select * from finish();
