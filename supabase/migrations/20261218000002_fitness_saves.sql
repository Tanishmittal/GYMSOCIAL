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

  -- Serialize record comparisons for concurrent saves from the same account.
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 0));
  insert into public.workout_sessions(user_id,save_key,title,notes,calories_burned,workout_type,started_at,ended_at,duration)
  values(p_user,p_key,p_workout->>'title',nullif(trim(p_workout->>'notes'),''),
         coalesce((p_workout->>'calories')::float,0),coalesce(p_workout->>'type','Strength'),
         now() - make_interval(mins=>minutes),now(),make_interval(mins=>minutes))
  on conflict (user_id,save_key) do nothing returning id into session_uuid;
  if session_uuid is null then
    select id into strict session_uuid from public.workout_sessions where user_id=p_user and save_key=p_key;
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

-- Recalculate weight record flags only. Preserve every session and set.
with ranked as (
  select s.id, w.user_id, w.created_at, w.id session_id,
    lower(trim(l.exercise_name)) movement, s.weight,
    row_number() over (partition by w.id, lower(trim(l.exercise_name))
      order by s.weight desc nulls last, s.reps desc nulls last, s.set_number, s.id) place
  from public.sets s join public.exercise_logs l on l.id = s.log_id
  join public.workout_sessions w on w.id = l.session_id
), bests as (
  select id, weight, max(weight) over (partition by user_id, movement
    order by created_at, session_id rows between unbounded preceding and 1 preceding) previous
  from ranked where place = 1
), flags as (
  select r.id, coalesce(b.previous > 0 and b.weight > b.previous, false) record
  from ranked r left join bests b on b.id = r.id
)
update public.sets s set is_pr = f.record from flags f
where f.id = s.id and s.is_pr is distinct from f.record;

-- Save the plan and its exercises together, including on a network retry.
create function public.save_private_plan(p_id uuid, p_name text, p_structure jsonb, p_rows jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
begin
  if auth.uid() is null or nullif(trim(p_name),'') is null or
     coalesce(jsonb_array_length(p_rows),0) = 0 then raise exception 'Invalid plan'; end if;
  insert into public.routines(id, creator_id, name, description, structure, is_public)
  values (p_id,auth.uid(),trim(p_name),'Personal workout plan',p_structure,false)
  on conflict (id) do nothing;
  if not found then
    if exists(select 1 from public.routines where id=p_id and creator_id=auth.uid()
              and name=trim(p_name) and structure=p_structure) then return p_id; end if;
    raise exception 'Plan conflict';
  end if;
  insert into public.routine_exercises(routine_id,exercise_id,exercise_name,order_index,
    target_sets,target_reps,target_weight_kg,rest_seconds,notes)
  select p_id,exercise_id,exercise_name,order_index,target_sets,target_reps,target_weight_kg,rest_seconds,notes
  from jsonb_to_recordset(p_rows) as x(exercise_id uuid,exercise_name text,order_index int,
    target_sets int,target_reps text,target_weight_kg float,rest_seconds int,notes text);
  return p_id;
end;
$$;
revoke all on function public.save_private_plan(uuid,text,jsonb,jsonb) from public,anon;
grant execute on function public.save_private_plan(uuid,text,jsonb,jsonb) to authenticated;
