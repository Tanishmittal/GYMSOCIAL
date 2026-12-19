-- Summarize only the caller's visible sessions. Count time once per session.
create or replace function public.my_workout_stats()
returns jsonb language sql stable security invoker set search_path = '' as $$
    with sessions as (
        select id, duration from public.workout_sessions where user_id = auth.uid()
    )
    select jsonb_build_object(
        'workouts', count(*),
        'hours', round(coalesce(sum(extract(epoch from duration)), 0)::numeric / 3600, 1),
        'volume', (select round(coalesce(sum(s.weight::numeric * s.reps), 0))
                   from sessions w join public.exercise_logs e on e.session_id = w.id
                   join public.sets s on s.log_id = e.id)
    ) from sessions;
$$;
revoke all on function public.my_workout_stats() from public, anon;
grant execute on function public.my_workout_stats() to authenticated;
