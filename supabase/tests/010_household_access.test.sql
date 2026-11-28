-- Invite-only sign-up and household access rules (docs/security.md).
begin;
select plan(35);

-- Arrange: household A (admin alex, member sam) and household B (admin olive).
update private.settings set allow_email_auth = false;

select tests.create_household('Household A', 'alex@a.test') as hh_a \gset
select tests.invite(:'hh_a', 'sam@a.test');
select tests.create_household('Household B', 'olive@b.test') as hh_b \gset

select tests.create_user('alex@a.test') as alex \gset
select tests.create_user('sam@a.test') as sam \gset
select tests.create_user('olive@b.test') as olive \gset

-- Sign-up ------------------------------------------------------------------

select throws_ok(
  $$ select tests.create_user('stranger@x.test') $$,
  'P0001', 'not_invited',
  'an uninvited Google account cannot sign up'
);

select tests.invite(:'hh_a', 'mallory@a.test');
select throws_ok(
  $$ select tests.create_user('mallory@a.test', 'email') $$,
  'P0001', 'not_invited',
  'an invited email cannot be claimed with an email/password account'
);

select is(
  (select role::text from public.household_members where user_id = :'alex'),
  'admin', 'an invited admin joins as admin'
);
select is(
  (select role::text from public.household_members where user_id = :'sam'),
  'member', 'an invited member joins as member'
);
select isnt(
  (select accepted_at from public.household_invites where email = 'sam@a.test'),
  null, 'accepting marks the invite used'
);
select is(
  (select display_name from public.profiles where id = :'sam'),
  'sam', 'a profile is created from the Google name'
);

-- Signed-out visitors ------------------------------------------------------

select tests.act_as_anon();
select throws_ok($$ select * from public.households $$, '42501', null, 'anon cannot read households');
select throws_ok($$ select * from public.profiles $$, '42501', null, 'anon cannot read profiles');
select throws_ok($$ select * from public.household_members $$, '42501', null, 'anon cannot read members');
select throws_ok($$ select * from public.household_invites $$, '42501', null, 'anon cannot read invites');
select tests.reset_role();

-- Another household --------------------------------------------------------

select tests.act_as(:'olive');
select is((select count(*) from public.households where id = :'hh_a'), 0::bigint,
  'another household is invisible');
select is((select count(*) from public.household_members where household_id = :'hh_a'), 0::bigint,
  'another household''s members are invisible');
select is((select count(*) from public.profiles where id in (:'alex', :'sam')), 0::bigint,
  'another household''s profiles are invisible');
select is((select count(*) from public.household_invites where household_id = :'hh_a'), 0::bigint,
  'another household''s invites are invisible');
select throws_ok(
  format($$ insert into public.household_invites (household_id, email, invited_by) values (%L, 'x@x.test', %L) $$, :'hh_a', :'olive'),
  '42501', null, 'cannot invite into another household'
);
select tests.reset_role();

-- Member -------------------------------------------------------------------

select tests.act_as(:'sam');
select is((select count(*) from public.households), 1::bigint, 'a member sees only their household');
select is((select count(*) from public.household_members), 2::bigint, 'a member sees their household''s members');
select is((select count(*) from public.profiles), 2::bigint, 'a member sees their household''s profiles');
select is((select count(*) from public.household_invites), 0::bigint, 'a member cannot see invites');
select throws_ok(
  format($$ insert into public.household_invites (household_id, email, invited_by) values (%L, 'x@x.test', %L) $$, :'hh_a', :'sam'),
  '42501', null, 'a member cannot invite'
);

update public.household_members set role = 'admin' where user_id = :'sam';
delete from public.household_members where user_id = :'alex';
update public.profiles set display_name = 'hacked' where id = :'alex';
update public.households set name = 'hacked' where id = :'hh_a';
select tests.reset_role();

select is((select role::text from public.household_members where user_id = :'sam'), 'member',
  'a member cannot promote themselves');
select is((select count(*) from public.household_members where user_id = :'alex'), 1::bigint,
  'a member cannot remove others');
select is((select display_name from public.profiles where id = :'alex'), 'alex',
  'a member cannot edit someone else''s profile');
select is((select name from public.households where id = :'hh_a'), 'Household A',
  'a member cannot rename the household');

select tests.act_as(:'sam');
select throws_ok($$ select private.create_household('Mine', 'me@x.test') $$, '42501', null,
  'members cannot create households');
select tests.reset_role();

-- Admin --------------------------------------------------------------------

select tests.act_as(:'alex');
select lives_ok(
  format($$ insert into public.household_invites (household_id, email, invited_by) values (%L, 'new@a.test', %L) $$, :'hh_a', :'alex'),
  'an admin can invite'
);
select throws_ok(
  format($$ insert into public.household_invites (household_id, email, invited_by) values (%L, 'other@a.test', %L) $$, :'hh_a', :'sam'),
  '42501', null, 'an admin cannot forge who sent an invite'
);
select is(
  (select count(*) from public.household_invites where household_id = :'hh_a' and accepted_at is null),
  2::bigint, 'an admin sees pending invites'
);
select throws_ok(
  format($$ delete from public.household_members where user_id = %L $$, :'alex'),
  'P0001', 'last_admin', 'the last admin cannot remove themselves'
);
delete from public.household_members where user_id = :'sam';
select is((select count(*) from public.household_members where household_id = :'hh_a'), 1::bigint,
  'an admin can remove a member');
select throws_ok(
  format($$ update public.household_members set household_id = %L where user_id = %L $$, :'hh_b', :'alex'),
  '42501', null, 'membership cannot be moved to another household'
);
select tests.reset_role();

-- Re-joining after removal ---------------------------------------------------

select tests.act_as(:'sam');
select is(public.accept_pending_invite(), false, 'a removed member without an invite stays out');
select tests.reset_role();
select tests.invite(:'hh_a', 'sam@a.test');
select tests.act_as(:'olive');
select is(public.accept_pending_invite(), false, 'nobody can take an invite meant for someone else');
select tests.reset_role();
select tests.act_as(:'sam');
select is(public.accept_pending_invite(), true, 'a re-invited member rejoins on next sign-in');
select is((select count(*) from public.households), 1::bigint, 'the re-joined member sees their household again');
select tests.reset_role();

select * from finish();
rollback;
