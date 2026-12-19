alter table public.user_goals add column if not exists exercise_id text references public.exercises(id) on delete set null;

-- Sending the weight column explicitly records a measurement, even at the same weight.
create or replace function public.record_profile_weight() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.weight > 0 and new.id = auth.uid() then
    insert into public.body_weight_logs(user_id,weight_kg) values(new.id,new.weight);
  end if;
  return new;
end;
$$;
drop trigger if exists record_profile_weight on public.profiles;
create trigger record_profile_weight after update of weight on public.profiles
for each row execute function public.record_profile_weight();

create or replace function public.save_workout(p_user uuid, p_key text, p_workout jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  session_uuid uuid;
  log_uuid uuid;
  exercise jsonb;
  previous_best float;
  best float;
  minutes integer := (p_workout->>'minutes')::integer;
begin
  if auth.uid() is null or p_user is distinct from auth.uid() then raise exception 'Sign in again'; end if;
  if nullif(p_key, '') is null or minutes is null or minutes < 1
     or (coalesce(jsonb_array_length(p_workout->'exercises'),0) = 0
         and coalesce(p_workout->>'type','') not in ('Cardio','HIIT','Mobility','Timed','Other')) then raise exception 'Invalid workout'; end if;

  -- Serialize record comparisons for concurrent saves from the same account.
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 0));
  insert into public.workout_sessions(user_id,save_key,title,notes,calories_burned,workout_type,started_at,ended_at,duration)
  values(p_user,p_key,p_workout->>'title',nullif(trim(p_workout->>'notes'),''),
         coalesce((p_workout->>'calories')::float,0),coalesce(p_workout->>'type','Strength'),
         now() - make_interval(mins=>minutes),now(),make_interval(mins=>minutes))
  on conflict (user_id,save_key) do nothing returning id into session_uuid;
  if session_uuid is null then
    select id into strict session_uuid from public.workout_sessions where user_id=p_user and save_key=p_key;
    -- A manual retry may correct the duration after a lost response.
    if p_workout->>'durationMode' = 'manual' then
      update public.workout_sessions
      set duration=make_interval(mins=>minutes), started_at=ended_at-make_interval(mins=>minutes)
      where id=session_uuid and user_id=p_user;
    end if;
    return session_uuid;
  end if;

  for exercise in
    select jsonb_build_object('name', min(trim(e.item->>'name')),
      'exerciseId', min(e.item->>'exerciseId'),
      'sets', jsonb_agg(s.item order by e.idx,s.idx))
    from jsonb_array_elements(p_workout->'exercises') with ordinality e(item,idx)
    left join lateral jsonb_array_elements(e.item->'sets') with ordinality s(item,idx) on true
    group by lower(trim(e.item->>'name')) order by min(e.idx)
  loop
    if nullif(trim(exercise->>'name'),'') is null or coalesce(jsonb_array_length(exercise->'sets'),0)=0
      or exists (select from jsonb_array_elements(exercise->'sets') s
                 where coalesce((s->>'weight')::float,-1)<0 or coalesce((s->>'reps')::integer,0)<1)
      then raise exception 'Invalid exercise or set'; end if;
    select coalesce(max(s.weight),0) into previous_best from public.sets s
      join public.exercise_logs l on l.id=s.log_id join public.workout_sessions w on w.id=l.session_id
      where w.user_id=p_user and lower(trim(l.exercise_name))=lower(exercise->>'name');
    select max((value->>'weight')::float) into best from jsonb_array_elements(exercise->'sets');
    insert into public.exercise_logs(session_id,exercise_name,exercise_id)
      values(session_uuid,exercise->>'name',(exercise->>'exerciseId')::uuid) returning id into log_uuid;
    insert into public.sets(log_id,set_number,weight,reps,is_pr)
      select log_uuid,ordinality,(value->>'weight')::float,(value->>'reps')::integer,
        previous_best > 0 and best > previous_best and
        row_number() over (order by (value->>'weight')::float desc, (value->>'reps')::int desc, ordinality) = 1
      from jsonb_array_elements(exercise->'sets') with ordinality;
  end loop;
  if p_workout->>'metricsDay' is not null and (p_workout->>'calories')::float>0 then
    insert into public.daily_metrics(user_id,log_date,calories_burned)
    values(p_user,(p_workout->>'metricsDay')::date,(p_workout->>'calories')::float)
    on conflict (user_id,log_date) do update set calories_burned=coalesce(daily_metrics.calories_burned,0)+excluded.calories_burned;
  end if;
  return session_uuid;
end;
$$;
revoke all on function public.save_workout(uuid,text,jsonb) from public;
grant execute on function public.save_workout(uuid,text,jsonb) to authenticated;

-- Keep the calendar small while counting consecutive days before today.
create or replace function public.my_tracking_days(p_today date, p_zone text)
returns table(date date, workouts boolean, nutrition boolean, water boolean, score int, prior_streak int)
language sql stable security invoker set search_path = '' as $$
  with events as (
    select (coalesce(ended_at, started_at, created_at) at time zone p_zone)::date d, 1 kind
    from public.workout_sessions where user_id=auth.uid()
    union all
    select (logged_at at time zone p_zone)::date, 2 from public.nutrition_logs where user_id=auth.uid()
    union all
    select log_date, 3 from public.daily_metrics where user_id=auth.uid() and water_intake>0
  ), days as (
    select d, bool_or(kind=1) w, bool_or(kind=2) n, bool_or(kind=3) h, count(distinct kind)::int points
    from events where d<=p_today group by d
  ), prior as (
    select d, row_number() over (order by d desc) rn from days where d<p_today
  )
  select p_today-i, coalesce(w,false), coalesce(n,false), coalesce(h,false), coalesce(points,0),
         (select count(*)::int from prior where p_today-d=rn)
  from generate_series(0,27) i left join days on d=p_today-i order by i desc;
$$;
revoke all on function public.my_tracking_days(date,text) from public;
grant execute on function public.my_tracking_days(date,text) to authenticated;
