-- Gopalan AI: security self-check
--
-- Creates three throw-away users (farmer A, farmer B, reviewer R) inside a
-- transaction, checks who can see what, then ROLLS BACK so nothing stays in
-- the database. Any failed check stops the script with "FAIL: ...".
--
-- Run in the Supabase dashboard after ALL migrations in supabase/migrations:
-- SQL Editor -> New query -> paste -> Run.
-- Expected last result: "All security checks passed".

begin;

-- Throw-away users (the sign-up trigger creates their profiles)
insert into auth.users (id, email, aud, role, raw_user_meta_data)
values
  ('00000000-0000-4000-8000-0000000000a1', 'rls-check-a@example.invalid', 'authenticated', 'authenticated', '{"full_name": "Farmer A"}'),
  ('00000000-0000-4000-8000-0000000000b1', 'rls-check-b@example.invalid', 'authenticated', 'authenticated', '{"full_name": "Farmer B"}'),
  ('00000000-0000-4000-8000-0000000000c1', 'rls-check-r@example.invalid', 'authenticated', 'authenticated', '{"full_name": "Reviewer R"}');

do $$
begin
  if (select count(*) from public.profiles where id in (
        '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-0000000000c1')) <> 3 then
    raise exception 'FAIL: profiles were not created on sign-up';
  end if;
end $$;

update public.profiles set role = 'reviewer' where id = '00000000-0000-4000-8000-0000000000c1';

-- ---- Act as farmer A ---------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-0000000000a1", "role": "authenticated"}', true);

insert into public.animals (id, species, name, tag_id)
values ('00000000-0000-4000-8000-00000000aa01', 'cow', 'Gauri', 'A-1');

insert into public.analyses (id, animal_id, photo_consent, photos, points, bcs_score, bcs_confidence)
values
  ('00000000-0000-4000-8000-00000000ab01', '00000000-0000-4000-8000-00000000aa01', false, '{}', '{"side": {}}', 3.25, 0.5),
  ('00000000-0000-4000-8000-00000000ab02', '00000000-0000-4000-8000-00000000aa01', true,
   '{"side": "00000000-0000-4000-8000-0000000000a1/x/side.jpg"}', '{"side": {}}', 2.75, 0.4);

insert into public.feed_prices (feed_id, price_per_kg) values ('wheat_straw', 6);
insert into public.feed_plans (animal_id, inputs, result, cost_per_day, status)
values ('00000000-0000-4000-8000-00000000aa01', '{}', '{}', 120, 'balanced');
insert into public.reminders (animal_id, kind, title, due_at, repeat)
values ('00000000-0000-4000-8000-00000000aa01', 'deworming', 'Deworm Gauri', now() + interval '1 day', 'none');

do $$
begin
  if (select count(*) from public.feed_prices) <> 1 then raise exception 'FAIL: A should see own feed price'; end if;
  if (select count(*) from public.feed_plans) <> 1 then raise exception 'FAIL: A should see own feed plan'; end if;
  if (select count(*) from public.reminders) <> 1 then raise exception 'FAIL: A should see own reminder'; end if;
  perform public.complete_reminder((select id from public.reminders limit 1));
  if (select count(*) from public.reminder_log) <> 1 then raise exception 'FAIL: A should see own reminder history'; end if;

  begin
    insert into public.reminders (kind, title, due_at, repeat) values ('custom', 'x', now(), 'every_n_days');
    raise exception 'FAIL: every_n_days accepted without a number of days';
  exception when check_violation then null;
  end;
  if (select count(*) from public.animals) <> 1 then raise exception 'FAIL: A should see exactly 1 animal'; end if;
  if (select count(*) from public.analyses) <> 2 then raise exception 'FAIL: A should see own 2 analyses'; end if;

  begin
    insert into public.analyses (points, photo_consent, photos) values ('{}', false, '{"side": "p.jpg"}');
    raise exception 'FAIL: photos were accepted without consent';
  exception when check_violation then null;
  end;

  begin
    insert into public.analyses (points, bcs_score) values ('{}', 3.1);
    raise exception 'FAIL: BCS 3.1 accepted (must be 0.25 steps)';
  exception when check_violation then null;
  end;

  begin
    update public.profiles set role = 'admin' where id = auth.uid();
    raise exception 'FAIL: a farmer changed their own role';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.reviews (analysis_id, decision, bcs_score)
    values ('00000000-0000-4000-8000-00000000ab02', 'confirmed', 2.75);
    raise exception 'FAIL: a farmer was able to write a review';
  exception when insufficient_privilege then null;
  end;

  begin
    perform * from public.review_queue(10);
    raise exception 'FAIL: a farmer opened the review queue';
  exception when insufficient_privilege then null;
  end;
end $$;

-- ---- Act as farmer B ---------------------------------------------------------
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-0000000000b1", "role": "authenticated"}', true);

do $$
begin
  if (select count(*) from public.animals) <> 0 then raise exception 'FAIL: B can see A''s animals'; end if;
  if (select count(*) from public.analyses) <> 0 then raise exception 'FAIL: B can see A''s analyses'; end if;
  if (select count(*) from public.profiles) <> 1 then raise exception 'FAIL: B can see other profiles'; end if;
  if (select count(*) from public.feed_prices) <> 0 then raise exception 'FAIL: B can see A''s feed prices'; end if;
  if (select count(*) from public.feed_plans) <> 0 then raise exception 'FAIL: B can see A''s feed plans'; end if;
  if (select count(*) from public.reminders) <> 0 then raise exception 'FAIL: B can see A''s reminders'; end if;
  if (select count(*) from public.reminder_log) <> 0 then raise exception 'FAIL: B can see A''s reminder history'; end if;

  begin
    insert into public.reminders (animal_id, kind, title, due_at)
    values ('00000000-0000-4000-8000-00000000aa01', 'custom', 'x', now());
    raise exception 'FAIL: B attached a reminder to A''s animal';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.feed_plans (animal_id, inputs, result, status)
    values ('00000000-0000-4000-8000-00000000aa01', '{}', '{}', 'short');
    raise exception 'FAIL: B attached a feed plan to A''s animal';
  exception when insufficient_privilege then null;
  end;

  update public.animals set name = 'hacked' where id = '00000000-0000-4000-8000-00000000aa01';
  if found then raise exception 'FAIL: B changed A''s animal'; end if;

  begin
    insert into public.analyses (animal_id, points) values ('00000000-0000-4000-8000-00000000aa01', '{}');
    raise exception 'FAIL: B attached an analysis to A''s animal';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.animals (owner_id, species) values ('00000000-0000-4000-8000-0000000000a1', 'cow');
    raise exception 'FAIL: B created an animal owned by A';
  exception when insufficient_privilege then null;
  end;
end $$;

-- ---- Act as reviewer R -------------------------------------------------------
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-0000000000c1", "role": "authenticated"}', true);

-- The database may already hold real consented analyses, which a reviewer may
-- also see, so these checks look only at the two test analyses created above.
do $$
declare
  test_ids uuid[] := array['00000000-0000-4000-8000-00000000ab01', '00000000-0000-4000-8000-00000000ab02']::uuid[];
  queue_before bigint;
begin
  if (select count(*) from public.analyses where id = any (test_ids)) <> 1
     or not exists (select 1 from public.analyses where id = '00000000-0000-4000-8000-00000000ab02') then
    raise exception 'FAIL: reviewer should see only the consented test analysis';
  end if;
  if (select count(*) from public.animals) <> 0 then raise exception 'FAIL: reviewer can see animals'; end if;

  if (select count(*) from public.review_queue(100) q where q.id = any (test_ids)) <> 1
     or not exists (select 1 from public.review_queue(100) q where q.id = '00000000-0000-4000-8000-00000000ab02') then
    raise exception 'FAIL: review queue should list the consented test analysis and not the other one';
  end if;
  queue_before := public.review_queue_size();

  insert into public.reviews (analysis_id, decision, bcs_score, notes)
  values ('00000000-0000-4000-8000-00000000ab02', 'corrected', 3.0, 'rls check');

  if exists (select 1 from public.review_queue(100) q where q.id = any (test_ids)) then
    raise exception 'FAIL: a reviewed analysis is still in the queue';
  end if;
  if public.review_queue_size() <> queue_before - 1 then
    raise exception 'FAIL: review queue size did not drop by 1 after the review';
  end if;

  begin
    insert into public.reviews (analysis_id, decision) values ('00000000-0000-4000-8000-00000000ab01', 'confirmed');
    raise exception 'FAIL: reviewer reviewed an analysis without consent';
  exception when insufficient_privilege then null;
  end;
end $$;

-- ---- Back to farmer A: can see the review of their analysis -------------------
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-0000000000a1", "role": "authenticated"}', true);

do $$
begin
  if (select count(*) from public.reviews) <> 1 then raise exception 'FAIL: owner cannot see the review of their analysis'; end if;
end $$;

-- ---- Tickets (#35): owners see their own, admins see all ---------------------
reset role;
insert into auth.users (id, email, aud, role, raw_user_meta_data)
values ('00000000-0000-4000-8000-0000000000d1', 'rls-check-admin@example.invalid', 'authenticated', 'authenticated', '{"full_name": "Admin D"}');
update public.profiles set role = 'admin' where id = '00000000-0000-4000-8000-0000000000d1';
set local role authenticated;

-- farmer A raises a ticket about their analysis
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-0000000000a1", "role": "authenticated"}', true);
insert into public.tickets (id, category, subject, analysis_id)
values ('00000000-0000-4000-8000-00000000ac01', 'wrong_score', 'RLS check ticket', '00000000-0000-4000-8000-00000000ab01');
insert into public.ticket_messages (ticket_id, body, from_staff)
values ('00000000-0000-4000-8000-00000000ac01', 'Please check (pretending to be staff)', true);

do $$
begin
  if (select count(*) from public.tickets where id = '00000000-0000-4000-8000-00000000ac01') <> 1 then
    raise exception 'FAIL: A cannot see own ticket';
  end if;
  if exists (select 1 from public.ticket_messages where from_staff) then
    raise exception 'FAIL: A could post a message marked as staff';
  end if;
  begin
    update public.tickets set status = 'answered' where id = '00000000-0000-4000-8000-00000000ac01';
    raise exception 'FAIL: A marked own ticket as answered';
  exception when insufficient_privilege then null;
  end;
end $$;

-- farmer B sees none of it and can't use A's analysis or post on A's ticket
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-0000000000b1", "role": "authenticated"}', true);

do $$
begin
  if (select count(*) from public.tickets) <> 0 then raise exception 'FAIL: B can see A''s tickets'; end if;
  if (select count(*) from public.ticket_messages) <> 0 then raise exception 'FAIL: B can see A''s ticket messages'; end if;
  begin
    perform public.create_ticket('wrong_score', 'Not my analysis', 'x', '00000000-0000-4000-8000-00000000ab01');
    raise exception 'FAIL: B raised a ticket with A''s analysis';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.ticket_messages (ticket_id, body) values ('00000000-0000-4000-8000-00000000ac01', 'hello');
    raise exception 'FAIL: B posted on A''s ticket';
  exception when insufficient_privilege then null;
  end;
end $$;

-- reviewer R is staff for reviews, but tickets are for admins only
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-0000000000c1", "role": "authenticated"}', true);

do $$
begin
  if (select count(*) from public.tickets) <> 0 then raise exception 'FAIL: reviewer can see users'' tickets'; end if;
end $$;

-- admin D sees A's ticket and replies; the reply is marked as staff and the ticket answered
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-0000000000d1", "role": "authenticated"}', true);
insert into public.ticket_messages (ticket_id, body) values ('00000000-0000-4000-8000-00000000ac01', 'We will look at it');

do $$
begin
  if (select count(*) from public.tickets where id = '00000000-0000-4000-8000-00000000ac01') <> 1 then
    raise exception 'FAIL: admin cannot see users'' tickets';
  end if;
  if not exists (select 1 from public.ticket_messages where ticket_id = '00000000-0000-4000-8000-00000000ac01' and from_staff) then
    raise exception 'FAIL: admin reply was not marked as staff';
  end if;
  if (select status from public.tickets where id = '00000000-0000-4000-8000-00000000ac01') <> 'answered' then
    raise exception 'FAIL: admin reply did not mark the ticket answered';
  end if;
end $$;

-- ---- Push subscriptions (#34): private; sending functions are server-only -----
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-0000000000a1", "role": "authenticated"}', true);
insert into public.push_subscriptions (endpoint, p256dh, auth) values ('https://push.example.invalid/rls-check', 'k', 'a');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-0000000000b1", "role": "authenticated"}', true);

do $$
begin
  if (select count(*) from public.push_subscriptions) <> 0 then raise exception 'FAIL: B can see A''s push subscriptions'; end if;
  begin
    perform * from public.push_due_reminders();
    raise exception 'FAIL: signed-in users can list everyone''s due reminders';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from public.push_unread_replies();
    raise exception 'FAIL: signed-in users can list everyone''s unread replies';
  exception when insufficient_privilege then null;
  end;
end $$;

-- ---- Anonymous visitors see nothing ------------------------------------------
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);

do $$
begin
  begin
    perform 1 from public.analyses limit 1;
    raise exception 'FAIL: anonymous visitors can read analyses';
  exception when insufficient_privilege then null;
  end;

  begin
    perform * from public.review_queue(10);
    raise exception 'FAIL: anonymous visitors can open the review queue';
  exception when insufficient_privilege then null;
  end;

  begin
    perform 1 from public.tickets limit 1;
    raise exception 'FAIL: anonymous visitors can read tickets';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
rollback;

select 'All security checks passed' as result;
