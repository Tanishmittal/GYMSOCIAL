-- Fix gym reviews: prevent duplicate reviews per user per gym and keep
-- gyms.rating consistent regardless of RLS (previously the client-side
-- rating recalculation failed for non-owners due to the owner-only
-- UPDATE policy on gyms).

-- 1. Dedupe existing reviews, keeping the most recent one per (gym_id, user_id)
delete from public.gym_reviews a
using public.gym_reviews b
where a.gym_id = b.gym_id
  and a.user_id = b.user_id
  and (a.created_at, a.id) < (b.created_at, b.id);

-- 2. Enforce one review per user per gym
alter table public.gym_reviews
  drop constraint if exists gym_reviews_gym_user_unique;
alter table public.gym_reviews
  add constraint gym_reviews_gym_user_unique unique (gym_id, user_id);

-- 3. Recalculate gyms.rating in the database so it no longer depends on
--    client-side updates that violate RLS for non-owner reviewers.
create or replace function public.recalc_gym_rating()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target uuid;
begin
  target := coalesce(new.gym_id, old.gym_id);
  if target is null then
    return null;
  end if;

  update public.gyms g
  set rating = coalesce((
    select round(avg(r.rating)::numeric, 1)
    from public.gym_reviews r
    where r.gym_id = target
  ), 0)
  where g.id = target;

  return null;
end;
$$;

drop trigger if exists trg_recalc_gym_rating on public.gym_reviews;
create trigger trg_recalc_gym_rating
after insert or update or delete on public.gym_reviews
for each row execute function public.recalc_gym_rating();

-- 4. Backfill ratings for gyms that already have reviews
update public.gyms g
set rating = coalesce((
  select round(avg(r.rating)::numeric, 1)
  from public.gym_reviews r
  where r.gym_id = g.id
), 0)
where exists (select 1 from public.gym_reviews r where r.gym_id = g.id);
