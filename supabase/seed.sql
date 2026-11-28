-- Local development seed. Never run against production.

-- Allow email/password test accounts locally (production only accepts Google).
update private.settings set allow_email_auth = true;

-- A test household with invites for the end-to-end test users.
-- Passwords for these accounts are set by e2e/global-setup.ts.
do $$
declare
  hid uuid;
begin
  hid := private.create_household('Test household', 'alex@example.test');
  insert into public.household_invites (household_id, email, role)
  values (hid, 'sam@example.test', 'member');
end;
$$;
