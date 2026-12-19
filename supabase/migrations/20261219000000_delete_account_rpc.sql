-- Soft account deletion with a 1-month reactivation grace period.
-- Apply with `supabase db push` before releasing the mobile update.

alter table public.profiles
    add column if not exists deleted_at timestamptz,
    add column if not exists scheduled_deletion_at timestamptz;

create index if not exists idx_profiles_scheduled_deletion_at
    on public.profiles (scheduled_deletion_at)
    where deleted_at is not null;

-- Helper used by restrictive RLS policies to hide content belonging to
-- deactivated accounts without leaking profile rows.
create or replace function public.is_account_deleted(target_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.profiles p
        where p.id = target_id
          and p.deleted_at is not null
    );
$$;

revoke all on function public.is_account_deleted(uuid) from public;
grant execute on function public.is_account_deleted(uuid) to anon, authenticated;

-- Hide soft-deleted profiles from everyone except the account owner
-- (the owner still needs to read their own deletion status to reactivate).
drop policy if exists "Hide soft-deleted profiles" on public.profiles;
create policy "Hide soft-deleted profiles" on public.profiles
    as restrictive
    for select
    to anon, authenticated
    using (deleted_at is null or id = auth.uid());

drop policy if exists "Hide soft-deleted posts" on public.posts;
create policy "Hide soft-deleted posts" on public.posts
    as restrictive
    for select
    to anon, authenticated
    using (author_id = auth.uid() or not public.is_account_deleted(author_id));

drop policy if exists "Hide soft-deleted stories" on public.stories;
create policy "Hide soft-deleted stories" on public.stories
    as restrictive
    for select
    to anon, authenticated
    using (user_id = auth.uid() or not public.is_account_deleted(user_id));

drop policy if exists "Hide soft-deleted comments" on public.post_comments;
create policy "Hide soft-deleted comments" on public.post_comments
    as restrictive
    for select
    to anon, authenticated
    using (author_id = auth.uid() or not public.is_account_deleted(author_id));

-- Schedule soft deletion for the calling user with a 1-month reactivation window.
create or replace function public.request_account_deletion()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_user_id uuid := auth.uid();
    v_deleted_at timestamptz;
    v_scheduled_at timestamptz;
begin
    if v_user_id is null then
        raise exception 'Not authenticated' using errcode = '42501';
    end if;

    select p.deleted_at, p.scheduled_deletion_at
      into v_deleted_at, v_scheduled_at
      from public.profiles p
     where p.id = v_user_id;

    if not found then
        raise exception 'Profile not found' using errcode = 'P0002';
    end if;

    if v_deleted_at is null then
        v_deleted_at := now();
        v_scheduled_at := v_deleted_at + interval '1 month';

        update public.profiles
           set deleted_at = v_deleted_at,
               scheduled_deletion_at = v_scheduled_at
         where id = v_user_id;
    end if;

    return jsonb_build_object(
        'deleted_at', v_deleted_at,
        'scheduled_deletion_at', v_scheduled_at
    );
end;
$$;

revoke all on function public.request_account_deletion() from public, anon;
grant execute on function public.request_account_deletion() to authenticated;

-- Cancel a pending soft deletion if the 1-month reactivation window has not expired.
create or replace function public.reactivate_account()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_user_id uuid := auth.uid();
    v_deleted_at timestamptz;
    v_scheduled_at timestamptz;
begin
    if v_user_id is null then
        raise exception 'Not authenticated' using errcode = '42501';
    end if;

    select p.deleted_at, p.scheduled_deletion_at
      into v_deleted_at, v_scheduled_at
      from public.profiles p
     where p.id = v_user_id;

    if not found then
        raise exception 'Profile not found' using errcode = 'P0002';
    end if;

    if v_deleted_at is null then
        return jsonb_build_object('reactivated', true);
    end if;

    if v_scheduled_at is not null and v_scheduled_at <= now() then
        raise exception 'Reactivation window has expired.' using errcode = 'P0001';
    end if;

    update public.profiles
       set deleted_at = null,
           scheduled_deletion_at = null
     where id = v_user_id;

    return jsonb_build_object('reactivated', true);
end;
$$;

revoke all on function public.reactivate_account() from public, anon;
grant execute on function public.reactivate_account() to authenticated;

-- Service-role only cleanup helper to permanently delete accounts whose
-- 1-month reactivation window has passed. Schedule via pg_cron or an Edge Function:
--   select public.purge_expired_deleted_accounts();
create or replace function public.purge_expired_deleted_accounts()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_count integer;
begin
    with expired as (
        select id
          from public.profiles
         where deleted_at is not null
           and scheduled_deletion_at is not null
           and scheduled_deletion_at <= now()
    ),
    deleted as (
        delete from auth.users u
         using expired e
         where u.id = e.id
         returning u.id
    )
    select count(*)::integer into v_count from deleted;

    return v_count;
end;
$$;

revoke all on function public.purge_expired_deleted_accounts() from public, anon, authenticated;
grant execute on function public.purge_expired_deleted_accounts() to service_role;
