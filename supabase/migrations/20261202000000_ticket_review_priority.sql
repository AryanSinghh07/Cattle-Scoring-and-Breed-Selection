-- Gopalan AI: "send to review queue" from a support ticket (#35, part 2)
--
-- When an admin sends a ticket's analysis to the review queue
-- (tickets.sent_to_review_at is set), that analysis is listed first, before
-- the least-confident ones. Everything else about the queue is unchanged:
-- consented analyses that no one has reviewed yet, reviewers/admins only.
--
-- Run once after 20261201000000_tickets.sql:
-- SQL Editor -> New query -> paste -> Run.

create or replace function public.review_queue(p_limit integer default 20)
returns setof public.analyses
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'Only reviewers and admins can open the review queue'
      using errcode = 'insufficient_privilege';
  end if;

  return query
    select a.*
    from public.analyses a
    where a.photo_consent
      and not exists (select 1 from public.reviews r where r.analysis_id = a.id)
    order by
      exists (
        select 1 from public.tickets t
        where t.analysis_id = a.id and t.sent_to_review_at is not null
      ) desc,
      a.bcs_confidence asc nulls first,
      a.created_at asc
    limit least(greatest(coalesce(p_limit, 20), 1), 100);
end;
$$;

comment on function public.review_queue(integer) is
  'Consented, not yet reviewed analyses: ones sent from a support ticket first, then least confident first. Reviewers/admins only.';

revoke all on function public.review_queue(integer) from public, anon;
grant execute on function public.review_queue(integer) to authenticated;
