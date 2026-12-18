-- Serialize reservations on the event row, including direct table inserts.
create or replace function public.check_event_capacity() returns trigger
language plpgsql security definer set search_path = '' as $$
declare capacity integer;
begin
  if tg_op = 'UPDATE' and old.event_id = new.event_id then return new; end if;
  select max_capacity into strict capacity from public.events where id = new.event_id for update;
  if capacity is not null and (select count(*) from public.event_attendees where event_id = new.event_id) >= capacity then
    raise exception 'Event is full';
  end if;
  return new;
end;
$$;
revoke all on function public.check_event_capacity() from public;
drop trigger if exists check_event_capacity on public.event_attendees;
create trigger check_event_capacity before insert or update of event_id on public.event_attendees
for each row execute function public.check_event_capacity();

alter table public.workout_sessions add column if not exists save_key text;
create unique index if not exists workout_save_key on public.workout_sessions(user_id, save_key);

-- A failed insert rolls back the entire session. Retrying a lost response is safe.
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
     or coalesce(jsonb_array_length(p_workout->'exercises'),0) = 0 then raise exception 'Invalid workout'; end if;

  insert into public.workout_sessions(user_id,save_key,title,notes,calories_burned,workout_type,started_at,ended_at,duration)
  values(p_user,p_key,p_workout->>'title',nullif(trim(p_workout->>'notes'),''),
         coalesce((p_workout->>'calories')::float,0),coalesce(p_workout->>'type','Strength'),
         now(),now(),make_interval(mins=>minutes))
  on conflict (user_id,save_key) do nothing returning id into session_uuid;
  if session_uuid is null then
    select id into strict session_uuid from public.workout_sessions where user_id=p_user and save_key=p_key;
    return session_uuid;
  end if;

  for exercise in select value from jsonb_array_elements(p_workout->'exercises') loop
    if nullif(trim(exercise->>'name'),'') is null or coalesce(jsonb_array_length(exercise->'sets'),0)=0
      or exists (select from jsonb_array_elements(exercise->'sets') s
                 where coalesce((s->>'weight')::float,-1)<0 or coalesce((s->>'reps')::integer,0)<1)
      then raise exception 'Invalid exercise or set'; end if;
    select coalesce(max(s.weight),0) into previous_best from public.sets s
      join public.exercise_logs l on l.id=s.log_id join public.workout_sessions w on w.id=l.session_id
      where w.user_id=p_user and lower(l.exercise_name)=lower(exercise->>'name');
    select max((value->>'weight')::float) into best from jsonb_array_elements(exercise->'sets');
    insert into public.exercise_logs(session_id,exercise_name,exercise_id)
      values(session_uuid,exercise->>'name',(exercise->>'exerciseId')::uuid) returning id into log_uuid;
    insert into public.sets(log_id,set_number,weight,reps,is_pr)
      select log_uuid,ordinality,(value->>'weight')::float,(value->>'reps')::integer,
        best>previous_best and (value->>'weight')::float=best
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
