-- Retire the original UUID catalog only. Keep historical UUIDs and display names.
-- Current catalog IDs are unrelated text identifiers, including leading zeroes.
begin;
set local lock_timeout = '5s';
lock table public.exercise_gif, public.routine_exercises, public.exercise_logs in access exclusive mode;

update public.routine_exercises r
set exercise_name = g.name
from public.exercise_gif g
where r.exercise_id = g.id and nullif(btrim(r.exercise_name), '') is null;

update public.exercise_logs l
set exercise_name = g.name
from public.exercise_gif g
where l.exercise_id = g.id and nullif(btrim(l.exercise_name), '') is null;

alter table public.routine_exercises drop constraint routine_exercises_exercise_id_fkey;
alter table public.exercise_logs drop constraint exercise_logs_exercise_id_fkey;
drop table public.exercise_gif restrict;
commit;
