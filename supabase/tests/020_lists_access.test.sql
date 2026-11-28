-- List privacy and permissions (docs/security.md, D2, D11).
begin;
select plan(32);

-- Arrange: household A (alex admin, sam member), household B (olive).
select tests.create_household('Household A', 'alex@a.test') as hh_a \gset
select tests.invite(:'hh_a', 'sam@a.test');
select tests.create_household('Household B', 'olive@b.test') as hh_b \gset
select tests.create_user('alex@a.test') as alex \gset
select tests.create_user('sam@a.test') as sam \gset
select tests.create_user('olive@b.test') as olive \gset

select tests.act_as(:'sam');
insert into public.lists (household_id, owner_id, kind, name, visibility)
values (:'hh_a', :'sam', 'checklist', 'Christmas gifts', 'private') returning id as sam_private \gset
insert into public.list_items (list_id, name, created_by)
values (:'sam_private', 'Secret present', :'sam');
insert into public.lists (household_id, owner_id, kind, name, visibility)
values (:'hh_a', :'sam', 'inventory', 'Freezer', 'shared') returning id as freezer \gset
insert into public.list_items (list_id, name, amount, created_by)
values (:'freezer', 'peas', '2 bags', :'sam') returning id as peas \gset
insert into public.list_items (list_id, name, created_by)
values (:'freezer', 'chili', :'sam') returning id as chili \gset
select tests.reset_role();

select tests.act_as(:'alex');
insert into public.lists (household_id, owner_id, kind, name, visibility)
values (:'hh_a', :'alex', 'checklist', 'Garage jobs', 'shared') returning id as alex_shared \gset
select tests.reset_role();

-- Signed-out visitors ------------------------------------------------------

select tests.act_as_anon();
select throws_ok($$ select * from public.lists $$, '42501', null, 'anon cannot read lists');
select throws_ok($$ select * from public.list_items $$, '42501', null, 'anon cannot read items');
select tests.reset_role();

-- Private lists: invisible to everyone else, admins included ----------------

select tests.act_as(:'sam');
select is((select count(*) from public.lists where household_id = :'hh_a'), 3::bigint,
  'the owner sees their private list and the shared lists');
select tests.reset_role();

select tests.act_as(:'alex');
select is((select count(*) from public.lists where id = :'sam_private'), 0::bigint,
  'an admin cannot see a member''s private list');
select is((select count(*) from public.list_items where list_id = :'sam_private'), 0::bigint,
  'an admin cannot see a private list''s items');
select is((select count(*) from public.list_items where name = 'Secret present'), 0::bigint,
  'private items do not show up in a search');
select throws_ok(
  format($$ insert into public.list_items (list_id, name, created_by) values (%L, 'x', %L) $$, :'sam_private', :'alex'),
  '42501', null, 'an admin cannot add to a private list'
);
update public.lists set name = 'hacked' where id = :'sam_private';
delete from public.list_items where list_id = :'sam_private';
select throws_ok(
  format($$ insert into public.list_pins (user_id, list_id) values (%L, %L) $$, :'alex', :'sam_private'),
  '42501', null, 'an admin cannot pin a private list'
);
select throws_ok(
  format($$ select public.apply_list_import(%L, '{}', '[]', '[{"name":"x"}]') $$, :'sam_private'),
  'P0001', 'not_allowed', 'an admin cannot import into a private list'
);
select tests.reset_role();

select is((select name from public.lists where id = :'sam_private'), 'Christmas gifts',
  'an admin cannot rename a private list');
select is((select count(*) from public.list_items where list_id = :'sam_private'), 1::bigint,
  'an admin cannot delete a private list''s items');

-- Another household --------------------------------------------------------

select tests.act_as(:'olive');
select is((select count(*) from public.lists where household_id = :'hh_a'), 0::bigint,
  'another household sees none of the lists');
select is((select count(*) from public.list_items where list_id = :'freezer'), 0::bigint,
  'another household sees none of the shared items');
select throws_ok(
  format($$ insert into public.lists (household_id, owner_id, kind, name, visibility) values (%L, %L, 'checklist', 'x', 'shared') $$, :'hh_a', :'olive'),
  '42501', null, 'nobody can create a list in another household'
);
select tests.reset_role();

-- Shared lists: any member edits -------------------------------------------

select tests.act_as(:'alex');
select is((select count(*) from public.list_items where list_id = :'freezer'), 2::bigint,
  'members see shared items');
select lives_ok(
  format($$ insert into public.list_items (list_id, name, created_by) values (%L, 'ice cream', %L) $$, :'freezer', :'alex'),
  'members add to shared lists'
);
select lives_ok(
  format($$ update public.lists set name = 'Big freezer' where id = %L $$, :'freezer'),
  'members rename shared lists'
);
select throws_ok(
  format($$ update public.lists set visibility = 'private' where id = %L $$, :'freezer'),
  'P0001', 'not_owner', 'only the owner changes who can see a list'
);
select throws_ok(
  format($$ insert into public.lists (household_id, owner_id, kind, name, visibility) values (%L, %L, 'checklist', 'x', 'private') $$, :'hh_a', :'sam'),
  '42501', null, 'nobody can create a list owned by someone else'
);
select throws_ok(
  format($$ update public.lists set kind = 'inventory' where id = %L $$, :'alex_shared'),
  '42501', null, 'a list''s kind cannot change'
);
select tests.reset_role();

-- Trash: owner, or admin for shared lists ----------------------------------

select tests.act_as(:'sam');
select throws_ok(
  format($$ update public.lists set deleted_at = now() where id = %L $$, :'alex_shared'),
  'P0001', 'not_allowed', 'a member cannot delete someone else''s shared list'
);
select tests.reset_role();

select tests.act_as(:'alex');
select lives_ok(
  format($$ update public.lists set deleted_at = now() where id = %L $$, :'freezer'),
  'an admin can delete a member''s shared list'
);
select tests.reset_role();
select is((select deleted_by from public.lists where id = :'freezer'), :'alex'::uuid,
  'the trash records who deleted the list');

select tests.act_as(:'sam');
select is((select count(*) from public.list_items where list_id = :'freezer'), 3::bigint,
  'items of a trashed list are still readable');
select throws_ok(
  format($$ insert into public.list_items (list_id, name, created_by) values (%L, 'x', %L) $$, :'freezer', :'sam'),
  '42501', null, 'a trashed list cannot be changed'
);
select lives_ok(
  format($$ update public.lists set deleted_at = null where id = %L $$, :'freezer'),
  'the owner can restore a list'
);
select tests.reset_role();

-- Pins ---------------------------------------------------------------------

select tests.act_as(:'sam');
insert into public.list_pins (user_id, list_id) values (:'sam', :'sam_private');
select tests.reset_role();
select tests.act_as(:'alex');
select is((select count(*) from public.list_pins), 0::bigint, 'pins are personal');
select tests.reset_role();

-- Paste import -------------------------------------------------------------

select tests.act_as(:'alex');
select lives_ok(
  format(
    $$ select public.apply_list_import(%L, array[%L]::uuid[], '[{"id":"%s","amount":"1 bag"}]', '[{"name":"perogies","amount":"1 box"}]') $$,
    :'freezer', :'chili', :'peas'
  ),
  'members can apply an import to a shared inventory'
);
select is(
  (select string_agg(name || ':' || coalesce(amount, ''), ', ' order by name) from public.list_items where list_id = :'freezer'),
  'ice cream:, peas:1 bag, perogies:1 box',
  'the import removes, updates and adds items in one step'
);
select tests.reset_role();

-- Permanent delete and purge -------------------------------------------------

select tests.act_as(:'sam');
delete from public.lists where id = :'freezer';
select tests.reset_role();
select is((select count(*) from public.lists where id = :'freezer'), 1::bigint,
  'a list must be in the trash before it can be deleted forever');

update public.lists set deleted_at = now() - interval '31 days' where id = :'sam_private';
update public.lists set deleted_at = now() - interval '5 days' where id = :'alex_shared';
select private.purge_trash();
select is((select count(*) from public.lists where id = :'sam_private'), 0::bigint,
  'lists in the trash for over 30 days are purged');
select is((select count(*) from public.lists where id = :'alex_shared'), 1::bigint,
  'recently trashed lists are kept');

select * from finish();
rollback;
