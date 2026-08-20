-- Migration: RLS hardening
-- Enables row level security on tables that currently have no RLS
-- (and where policies created earlier were inert), plus missing policies.
-- Every table gets a select-all (public) policy plus owner-scoped write policies,
-- so enabling RLS does not break the app.

-- Helper-free pattern: guard each table with to_regclass

do $$
begin
    if to_regclass('public.posts') is not null then
        execute 'alter table public.posts enable row level security';
    end if;
    if to_regclass('public.post_likes') is not null then
        execute 'alter table public.post_likes enable row level security';
    end if;
    if to_regclass('public.post_comments') is not null then
        execute 'alter table public.post_comments enable row level security';
    end if;
    if to_regclass('public.gyms') is not null then
        execute 'alter table public.gyms enable row level security';
    end if;
    if to_regclass('public.gym_amenities') is not null then
        execute 'alter table public.gym_amenities enable row level security';
    end if;
    if to_regclass('public.gym_plans') is not null then
        execute 'alter table public.gym_plans enable row level security';
    end if;
    if to_regclass('public.gym_classes') is not null then
        execute 'alter table public.gym_classes enable row level security';
    end if;
    if to_regclass('public.gym_reviews') is not null then
        execute 'alter table public.gym_reviews enable row level security';
    end if;
    if to_regclass('public.messages') is not null then
        execute 'alter table public.messages enable row level security';
    end if;
    if to_regclass('public.notifications') is not null then
        execute 'alter table public.notifications enable row level security';
    end if;
    if to_regclass('public.user_blocks') is not null then
        execute 'alter table public.user_blocks enable row level security';
    end if;
    if to_regclass('public.reports') is not null then
        execute 'alter table public.reports enable row level security';
    end if;
    if to_regclass('public.trainers') is not null then
        execute 'alter table public.trainers enable row level security';
    end if;
    if to_regclass('public.exercises') is not null then
        execute 'alter table public.exercises enable row level security';
    end if;
    if to_regclass('public.routines') is not null then
        execute 'alter table public.routines enable row level security';
    end if;
    if to_regclass('public.workout_sessions') is not null then
        execute 'alter table public.workout_sessions enable row level security';
    end if;
    if to_regclass('public.exercise_logs') is not null then
        execute 'alter table public.exercise_logs enable row level security';
    end if;
    if to_regclass('public.sets') is not null then
        execute 'alter table public.sets enable row level security';
    end if;
    if to_regclass('public.user_achievements') is not null then
        execute 'alter table public.user_achievements enable row level security';
    end if;
    if to_regclass('public.daily_metrics') is not null then
        execute 'alter table public.daily_metrics enable row level security';
    end if;
end $$;

-- 1. Messages: conversation participants only
do $$
begin
    if to_regclass('public.messages') is not null then
        if not exists (select 1 from pg_policies where tablename = 'messages' and policyname = 'Users can view their conversations') then
            create policy "Users can view their conversations" on public.messages for select using (auth.uid() in (sender_id, receiver_id));
        end if;
        if not exists (select 1 from pg_policies where tablename = 'messages' and policyname = 'Users can send messages') then
            create policy "Users can send messages" on public.messages for insert with check (auth.uid() = sender_id);
        end if;
        if not exists (select 1 from pg_policies where tablename = 'messages' and policyname = 'Users can update their conversations') then
            create policy "Users can update their conversations" on public.messages for update using (auth.uid() in (sender_id, receiver_id));
        end if;
    end if;
end $$;

-- 2. Notifications: owner only
do $$
begin
    if to_regclass('public.notifications') is not null then
        if not exists (select 1 from pg_policies where tablename = 'notifications' and policyname = 'Users can view their notifications') then
            create policy "Users can view their notifications" on public.notifications for select using (auth.uid() = user_id);
        end if;
        if not exists (select 1 from pg_policies where tablename = 'notifications' and policyname = 'Users can update their notifications') then
            create policy "Users can update their notifications" on public.notifications for update using (auth.uid() = user_id);
        end if;
        if not exists (select 1 from pg_policies where tablename = 'notifications' and policyname = 'Users can delete their notifications') then
            create policy "Users can delete their notifications" on public.notifications for delete using (auth.uid() = user_id);
        end if;
    end if;
end $$;

-- 3. user_blocks: participants only
do $$
begin
    if to_regclass('public.user_blocks') is not null then
        if not exists (select 1 from pg_policies where tablename = 'user_blocks' and policyname = 'Users can view their blocks') then
            create policy "Users can view their blocks" on public.user_blocks for select using (auth.uid() in (blocker_id, blocked_id));
        end if;
        if not exists (select 1 from pg_policies where tablename = 'user_blocks' and policyname = 'Users can block other users') then
            create policy "Users can block other users" on public.user_blocks for insert with check (auth.uid() = blocker_id);
        end if;
        if not exists (select 1 from pg_policies where tablename = 'user_blocks' and policyname = 'Users can unblock users') then
            create policy "Users can unblock users" on public.user_blocks for delete using (auth.uid() = blocker_id);
        end if;
    end if;
end $$;

-- 4. reports: reporter only
do $$
begin
    if to_regclass('public.reports') is not null then
        if not exists (select 1 from pg_policies where tablename = 'reports' and policyname = 'Users can view their reports') then
            create policy "Users can view their reports" on public.reports for select using (auth.uid() = reporter_id);
        end if;
        if not exists (select 1 from pg_policies where tablename = 'reports' and policyname = 'Users can file reports') then
            create policy "Users can file reports" on public.reports for insert with check (auth.uid() = reporter_id);
        end if;
    end if;
end $$;

-- 5. trainers: profile owner manages, everyone views
do $$
begin
    if to_regclass('public.trainers') is not null then
        if not exists (select 1 from pg_policies where tablename = 'trainers' and policyname = 'Trainers are viewable by everyone') then
            create policy "Trainers are viewable by everyone" on public.trainers for select using (true);
        end if;
        if not exists (select 1 from pg_policies where tablename = 'trainers' and policyname = 'Trainers can manage their own profile') then
            create policy "Trainers can manage their own profile" on public.trainers for all using (auth.uid() = user_id);
        end if;
    end if;
end $$;

-- 6. exercises: read-only catalog for users
do $$
begin
    if to_regclass('public.exercises') is not null then
        if not exists (select 1 from pg_policies where tablename = 'exercises' and policyname = 'Exercises are viewable by everyone') then
            create policy "Exercises are viewable by everyone" on public.exercises for select using (true);
        end if;
    end if;
end $$;

-- 7. routines: public or own; owner manages
do $$
begin
    if to_regclass('public.routines') is not null then
        if not exists (select 1 from pg_policies where tablename = 'routines' and policyname = 'Routines are viewable by everyone') then
            create policy "Routines are viewable by everyone" on public.routines for select using (is_public = true or creator_id = auth.uid());
        end if;
        if not exists (select 1 from pg_policies where tablename = 'routines' and policyname = 'Users can create routines') then
            create policy "Users can create routines" on public.routines for insert with check (auth.uid() = creator_id);
        end if;
        if not exists (select 1 from pg_policies where tablename = 'routines' and policyname = 'Users can update their routines') then
            create policy "Users can update their routines" on public.routines for update using (auth.uid() = creator_id);
        end if;
        if not exists (select 1 from pg_policies where tablename = 'routines' and policyname = 'Users can delete their routines') then
            create policy "Users can delete their routines" on public.routines for delete using (auth.uid() = creator_id);
        end if;
    end if;
end $$;

-- 8. workout_sessions: owner only
do $$
begin
    if to_regclass('public.workout_sessions') is not null then
        if not exists (select 1 from pg_policies where tablename = 'workout_sessions' and policyname = 'Users can view their workout sessions') then
            create policy "Users can view their workout sessions" on public.workout_sessions for select using (auth.uid() = user_id);
        end if;
        if not exists (select 1 from pg_policies where tablename = 'workout_sessions' and policyname = 'Users can create workout sessions') then
            create policy "Users can create workout sessions" on public.workout_sessions for insert with check (auth.uid() = user_id);
        end if;
        if not exists (select 1 from pg_policies where tablename = 'workout_sessions' and policyname = 'Users can update their workout sessions') then
            create policy "Users can update their workout sessions" on public.workout_sessions for update using (auth.uid() = user_id);
        end if;
        if not exists (select 1 from pg_policies where tablename = 'workout_sessions' and policyname = 'Users can delete their workout sessions') then
            create policy "Users can delete their workout sessions" on public.workout_sessions for delete using (auth.uid() = user_id);
        end if;
    end if;
end $$;

-- 9. exercise_logs: scoped through owning session
do $$
begin
    if to_regclass('public.exercise_logs') is not null then
        if not exists (select 1 from pg_policies where tablename = 'exercise_logs' and policyname = 'Users can view their exercise logs') then
            create policy "Users can view their exercise logs" on public.exercise_logs for select using (
                exists (select 1 from public.workout_sessions where id = exercise_logs.session_id and user_id = auth.uid())
            );
        end if;
        if not exists (select 1 from pg_policies where tablename = 'exercise_logs' and policyname = 'Users can log exercises') then
            create policy "Users can log exercises" on public.exercise_logs for insert with check (
                exists (select 1 from public.workout_sessions where id = exercise_logs.session_id and user_id = auth.uid())
            );
        end if;
        if not exists (select 1 from pg_policies where tablename = 'exercise_logs' and policyname = 'Users can update their exercise logs') then
            create policy "Users can update their exercise logs" on public.exercise_logs for update using (
                exists (select 1 from public.workout_sessions where id = exercise_logs.session_id and user_id = auth.uid())
            );
        end if;
        if not exists (select 1 from pg_policies where tablename = 'exercise_logs' and policyname = 'Users can delete their exercise logs') then
            create policy "Users can delete their exercise logs" on public.exercise_logs for delete using (
                exists (select 1 from public.workout_sessions where id = exercise_logs.session_id and user_id = auth.uid())
            );
        end if;
    end if;
end $$;

-- 10. sets: scoped through log -> owning session
do $$
begin
    if to_regclass('public.sets') is not null then
        if not exists (select 1 from pg_policies where tablename = 'sets' and policyname = 'Users can view their sets') then
            create policy "Users can view their sets" on public.sets for select using (
                exists (select 1 from public.exercise_logs where id = sets.log_id)
            );
        end if;
        if not exists (select 1 from pg_policies where tablename = 'sets' and policyname = 'Users can add sets to their logs') then
            create policy "Users can add sets to their logs" on public.sets for insert with check (
                exists (select 1 from public.exercise_logs where id = sets.log_id)
            );
        end if;
        if not exists (select 1 from pg_policies where tablename = 'sets' and policyname = 'Users can update their sets') then
            create policy "Users can update their sets" on public.sets for update using (
                exists (select 1 from public.exercise_logs where id = sets.log_id)
            );
        end if;
        if not exists (select 1 from pg_policies where tablename = 'sets' and policyname = 'Users can delete their sets') then
            create policy "Users can delete their sets" on public.sets for delete using (
                exists (select 1 from public.exercise_logs where id = sets.log_id)
            );
        end if;
    end if;
end $$;

-- 11. user_achievements: viewable by everyone, owner earns
do $$
begin
    if to_regclass('public.user_achievements') is not null then
        if not exists (select 1 from pg_policies where tablename = 'user_achievements' and policyname = 'Achievements are viewable by everyone') then
            create policy "Achievements are viewable by everyone" on public.user_achievements for select using (true);
        end if;
        if not exists (select 1 from pg_policies where tablename = 'user_achievements' and policyname = 'Users can earn achievements') then
            create policy "Users can earn achievements" on public.user_achievements for insert with check (auth.uid() = user_id);
        end if;
    end if;
end $$;

-- 12. daily_metrics: owner only
do $$
begin
    if to_regclass('public.daily_metrics') is not null then
        if not exists (select 1 from pg_policies where tablename = 'daily_metrics' and policyname = 'Users can view their daily metrics') then
            create policy "Users can view their daily metrics" on public.daily_metrics for select using (auth.uid() = user_id);
        end if;
        if not exists (select 1 from pg_policies where tablename = 'daily_metrics' and policyname = 'Users can log their daily metrics') then
            create policy "Users can log their daily metrics" on public.daily_metrics for insert with check (auth.uid() = user_id);
        end if;
        if not exists (select 1 from pg_policies where tablename = 'daily_metrics' and policyname = 'Users can update their daily metrics') then
            create policy "Users can update their daily metrics" on public.daily_metrics for update using (auth.uid() = user_id);
        end if;
    end if;
end $$;

-- 13. Re-apply inert policies for tables that got RLS enabled here
--     (original policies were created in the initial schema but never took effect)
drop policy if exists "Users can update own reviews" on public.gym_reviews;
create policy "Users can update own reviews" on public.gym_reviews for update using (auth.uid() = user_id);

drop policy if exists "Users can delete own reviews" on public.gym_reviews;
create policy "Users can delete own reviews" on public.gym_reviews for delete using (auth.uid() = user_id);

drop policy if exists "Gym owners can manage their gym classes" on public.gym_classes;
create policy "Gym owners can manage their gym classes" on public.gym_classes for all using (
    exists (select 1 from public.gyms where id = gym_classes.gym_id and owner_id = auth.uid())
);

drop policy if exists "Gym owners can manage their gym amenities" on public.gym_amenities;
create policy "Gym owners can manage their gym amenities" on public.gym_amenities for all using (
    exists (select 1 from public.gyms where id = gym_amenities.gym_id and owner_id = auth.uid())
);

drop policy if exists "Gym owners can manage their gym plans" on public.gym_plans;
create policy "Gym owners can manage their gym plans" on public.gym_plans for all using (
    exists (select 1 from public.gyms where id = gym_plans.gym_id and owner_id = auth.uid())
);

-- 14. Enable realtime for notifications
do $$
begin
    if to_regclass('public.notifications') is not null and exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
        begin
            alter publication supabase_realtime add table public.notifications;
        exception when duplicate_object then null;
        end;
    end if;
end $$;

-- 15. Extend delete_gym_cascade for posts.gym_id + bookings.gym_id (added in migration 06)
create or replace function public.delete_gym_cascade(target_gym_id uuid)
returns void
language plpgsql
security definer
as $$
begin
  if not exists (select 1 from public.gyms where id = target_gym_id and owner_id = auth.uid()) then
     raise exception 'Not authorized to delete this gym';
  end if;

  delete from public.bookings
  where class_id in (select id from public.gym_classes where gym_id = target_gym_id)
     or gym_id = target_gym_id;

  delete from public.event_attendees
  where event_id in (select id from public.events where gym_id = target_gym_id);

  delete from public.events where gym_id = target_gym_id;
  delete from public.gym_classes where gym_id = target_gym_id;
  delete from public.gym_plans where gym_id = target_gym_id;
  delete from public.gym_amenities where gym_id = target_gym_id;
  delete from public.gym_reviews where gym_id = target_gym_id;

  update public.workout_sessions set gym_id = null where gym_id = target_gym_id;
  update public.posts set gym_id = null where gym_id = target_gym_id;

  delete from public.gyms where id = target_gym_id;
end;
$$;