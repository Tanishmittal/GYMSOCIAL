-- Do not reinterpret a request made under the old recovery promise.
do $$
declare job bigint;
begin
    lock table public.profiles in share row exclusive mode;
    if exists (select 1 from public.profiles where deleted_at is not null) then
        raise exception 'Resolve existing scheduled deletions before enabling immediate deletion';
    end if;
    if to_regclass('cron.job') is not null then
        for job in select jobid from cron.job
                   where command ~* '^\s*select\s+(public\.)?purge_expired_deleted_accounts\(\s*\)\s*;?\s*$'
        loop
            perform cron.unschedule(job);
        end loop;
        if exists (select 1 from cron.job where active and command ilike '%purge_expired_deleted_accounts%') then
            raise exception 'Review nonstandard account purge schedule';
        end if;
    end if;
end $$;

drop function if exists public.request_account_deletion();
drop function if exists public.reactivate_account();
drop function if exists public.purge_expired_deleted_accounts();

-- The caller cannot supply another account ID. Any failure rolls back every step.
create function public.delete_my_account_now()
returns boolean language plpgsql security definer set search_path = '' as $$
declare
    me uuid := auth.uid();
    owned uuid[];
begin
    if me is null then raise exception 'Sign in required' using errcode = '42501'; end if;
    perform 1 from auth.users where id = me for update;
    if not found then raise exception 'Account not found'; end if;
    perform 1 from public.profiles where id = me for update;
    owned := array(select id from public.gyms where owner_id = me for update);

    -- Preserve unrelated members' posts, workout history and class bookings.
    update public.posts set gym_id = null where gym_id = any(owned) and author_id <> me;
    update public.workout_sessions set gym_id = null where gym_id = any(owned) and user_id <> me;
    update public.gym_classes set instructor_id = null where instructor_id = me;
    update public.bookings set trainer_id = null where trainer_id = me;
    delete from public.bookings where user_id = me or gym_id = any(owned)
        or class_id in (select id from public.gym_classes where gym_id = any(owned));
    delete from public.gym_classes where gym_id = any(owned);
    delete from public.gym_reviews where user_id = me or gym_id = any(owned);
    delete from public.gym_amenities where gym_id = any(owned);
    delete from public.gym_plans where gym_id = any(owned);
    delete from public.gyms where id = any(owned);

    delete from public.followers where follower_id = me or following_id = me;
    delete from public.user_blocks where blocker_id = me or blocked_id = me;
    delete from public.reports where reporter_id = me;
    delete from public.comment_likes where user_id = me;
    delete from public.post_likes where user_id = me;
    delete from public.post_comments where author_id = me;
    delete from public.posts where author_id = me;
    delete from public.stories where user_id = me;
    delete from public.messages where sender_id = me or receiver_id = me;
    delete from public.notifications where user_id = me or data->>'actorId' = me::text;

    delete from public.sets where log_id in (
        select l.id from public.exercise_logs l join public.workout_sessions w
          on w.id = l.session_id where w.user_id = me
    );
    delete from public.exercise_logs where session_id in
        (select id from public.workout_sessions where user_id = me);
    delete from public.workout_sessions where user_id = me;
    delete from public.user_schedules where user_id = me;
    update public.user_schedules set routine_id = null where routine_id in
        (select id from public.routines where creator_id = me);
    delete from public.routines where creator_id = me;
    delete from public.user_achievements where user_id = me;
    delete from public.daily_metrics where user_id = me;
    delete from public.user_goals where user_id = me;
    delete from public.nutrition_logs where user_id = me;
    delete from public.body_weight_logs where user_id = me;

    -- Remaining dependent rows cascade. The auth deletion trigger queues Storage files.
    delete from public.profiles where id = me;
    delete from auth.users where id = me;
    if not found then raise exception 'Account deletion failed'; end if;
    return true;
end;
$$;
revoke all on function public.delete_my_account_now() from public, anon, authenticated;
grant execute on function public.delete_my_account_now() to authenticated;
