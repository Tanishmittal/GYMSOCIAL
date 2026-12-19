-- Child exercise rows must follow the parent's sharing settings.
drop policy if exists "Routine exercises are viewable by everyone" on public.routine_exercises;
create policy "Read exercises of visible routines" on public.routine_exercises
for select using (exists (
    select 1 from public.routines r where r.id = routine_id
    and (r.creator_id = auth.uid() or r.is_public is true)
));
