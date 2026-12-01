-- Gopalan AI: photos in help questions (#99)
--
-- A message can carry up to 3 photos (a screenshot, or a photo of the animal).
-- Files live in the private bucket "ticket-photos" at
--   <ticket owner id>/<upload id>/<n>.jpg
-- so the owner and the team (admins) can read them, and nobody else.
--
-- Run once after 20261204000000_reminder_log.sql:
-- SQL Editor -> New query -> paste -> Run.

-- ---------------------------------------------------------------------------
-- Storage
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ticket-photos', 'ticket-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Owners upload into their own folder; admins upload into the folder of the
-- ticket's owner when they reply with a photo.
create policy "ticket-photos: owner or admin upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'ticket-photos'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.app_role()) = 'admin')
  );

create policy "ticket-photos: owner or admin read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'ticket-photos'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.app_role()) = 'admin')
  );

-- Only to clean up after a failed send.
create policy "ticket-photos: owner delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'ticket-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------------------------------------------------------------------------
-- Messages: attachments
-- ---------------------------------------------------------------------------

alter table public.ticket_messages
  add column attachments text[] not null default '{}'
    check (cardinality(attachments) <= 3);

-- A message needs text, or at least one photo.
alter table public.ticket_messages drop constraint ticket_messages_body_check;
alter table public.ticket_messages add constraint ticket_messages_body_check
  check (char_length(body) <= 4000 and (char_length(btrim(body)) >= 1 or cardinality(attachments) >= 1));

-- Who wrote the message is decided here (as before), and every photo must be
-- in the ticket owner's folder, so nobody can point at someone else's files.
create or replace function public.ticket_messages_set_author()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_owner uuid;
  v_path text;
begin
  new.author_id := auth.uid();
  new.from_staff := public.app_role() = 'admin';
  new.created_at := now();

  if cardinality(new.attachments) > 0 then
    select owner_id into v_owner from public.tickets where id = new.ticket_id;
    foreach v_path in array new.attachments loop
      if v_owner is null
         or v_path !~ ('^' || v_owner::text || '/[0-9a-f-]{36}/[0-9]\.(jpg|png|webp)$') then
        raise exception 'photo % is not in this ticket''s folder', v_path
          using errcode = 'insufficient_privilege';
      end if;
    end loop;
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- create_ticket: now with photos (the old 4-argument version is replaced)
-- ---------------------------------------------------------------------------

drop function public.create_ticket(text, text, text, uuid);

create or replace function public.create_ticket(
  p_category text,
  p_subject text,
  p_body text,
  p_analysis_id uuid default null,
  p_attachments text[] default '{}'
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.tickets (category, subject, analysis_id)
  values (p_category, btrim(p_subject), p_analysis_id)
  returning id into v_id;

  insert into public.ticket_messages (ticket_id, body, attachments)
  values (v_id, btrim(p_body), coalesce(p_attachments, '{}'));
  return v_id;
end;
$$;

revoke all on function public.create_ticket(text, text, text, uuid, text[]) from public, anon;
grant execute on function public.create_ticket(text, text, text, uuid, text[]) to authenticated;
