-- Migration: GymSocial fixes & feature wiring
-- Adds missing tables/columns/bucket referenced by the app code:
--   routine_exercises, progress_photos, user_challenges, challenges, events, event_attendees
--   bookings.gym_id + bookings.booking_type, exercises.category, routines image/duration/difficulty

-- 1. Missing columns
ALTER TABLE public.bookings
    ADD COLUMN IF NOT EXISTS gym_id uuid REFERENCES public.gyms(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS booking_type text DEFAULT 'class';

ALTER TABLE public.exercises
    ADD COLUMN IF NOT EXISTS category text;

ALTER TABLE public.routines
    ADD COLUMN IF NOT EXISTS image_url text,
    ADD COLUMN IF NOT EXISTS estimated_duration int,
    ADD COLUMN IF NOT EXISTS difficulty_level text;

-- 2. routine_exercises
create table if not exists public.routine_exercises (
    id uuid default gen_random_uuid() primary key,
    routine_id uuid references public.routines(id) on delete cascade not null,
    exercise_id uuid references public.exercises(id),
    exercise_name text,
    order_index int default 0,
    target_sets int default 3,
    target_reps text,
    target_weight_kg float,
    rest_seconds int default 60,
    notes text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.routine_exercises enable row level security;

do $$
begin
    if not exists (select 1 from pg_policies where tablename = 'routine_exercises' and policyname = 'Routine exercises are viewable by everyone') then
        create policy "Routine exercises are viewable by everyone" on public.routine_exercises for select using (true);
    end if;
    if not exists (select 1 from pg_policies where tablename = 'routine_exercises' and policyname = 'Users can manage their routine exercises') then
        create policy "Users can manage their routine exercises" on public.routine_exercises for all using (
            exists (select 1 from public.routines where id = routine_exercises.routine_id and creator_id = auth.uid())
        );
    end if;
end $$;

-- 3. progress_photos
create table if not exists public.progress_photos (
    id uuid default gen_random_uuid() primary key,
    user_id uuid references public.profiles(id) on delete cascade not null,
    photo_url text not null,
    label text default 'Progress Photo',
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.progress_photos enable row level security;

do $$
begin
    if not exists (select 1 from pg_policies where tablename = 'progress_photos' and policyname = 'Progress photos are viewable by everyone') then
        create policy "Progress photos are viewable by everyone" on public.progress_photos for select using (true);
    end if;
    if not exists (select 1 from pg_policies where tablename = 'progress_photos' and policyname = 'Users can add their own progress photos') then
        create policy "Users can add their own progress photos" on public.progress_photos for insert with check (auth.uid() = user_id);
    end if;
    if not exists (select 1 from pg_policies where tablename = 'progress_photos' and policyname = 'Users can delete their own progress photos') then
        create policy "Users can delete their own progress photos" on public.progress_photos for delete using (auth.uid() = user_id);
    end if;
end $$;

-- 4. challenges catalog + user_challenges
create table if not exists public.challenges (
    id uuid default gen_random_uuid() primary key,
    title text not null,
    description text,
    icon text default 'dumbbell.fill',
    color text default '#FF6B6B',
    start_date date,
    end_date date,
    rules jsonb default '[]'::jsonb,
    total_days int default 30,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.challenges enable row level security;

create table if not exists public.user_challenges (
    id uuid default gen_random_uuid() primary key,
    user_id uuid references public.profiles(id) on delete cascade not null,
    challenge_id uuid references public.challenges(id) on delete cascade,
    title text not null,
    progress int default 0 not null,
    total int default 30 not null,
    icon text default 'dumbbell.fill',
    color text default '#FF6B6B',
    completed boolean default false not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.user_challenges enable row level security;

do $$
begin
    if not exists (select 1 from pg_policies where tablename = 'challenges' and policyname = 'Challenges are viewable by everyone') then
        create policy "Challenges are viewable by everyone" on public.challenges for select using (true);
    end if;
    if not exists (select 1 from pg_policies where tablename = 'user_challenges' and policyname = 'User challenges are viewable by everyone') then
        create policy "User challenges are viewable by everyone" on public.user_challenges for select using (true);
    end if;
    if not exists (select 1 from pg_policies where tablename = 'user_challenges' and policyname = 'Users can manage their user challenges') then
        create policy "Users can manage their user challenges" on public.user_challenges for all using (auth.uid() = user_id);
    end if;
end $$;

-- 5. events + event_attendees
create table if not exists public.events (
    id uuid default gen_random_uuid() primary key,
    gym_id uuid references public.gyms(id) on delete cascade,
    title text not null,
    description text,
    image_url text,
    starts_at timestamp with time zone not null,
    ends_at timestamp with time zone,
    location text,
    max_capacity int default 30,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.events enable row level security;

create table if not exists public.event_attendees (
    event_id uuid references public.events(id) on delete cascade not null,
    user_id uuid references public.profiles(id) on delete cascade not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    primary key (event_id, user_id)
);

alter table public.event_attendees enable row level security;

do $$
begin
    if not exists (select 1 from pg_policies where tablename = 'events' and policyname = 'Events are viewable by everyone') then
        create policy "Events are viewable by everyone" on public.events for select using (true);
    end if;
    if not exists (select 1 from pg_policies where tablename = 'events' and policyname = 'Authenticated users can create events') then
        create policy "Authenticated users can create events" on public.events for insert with check (auth.uid() is not null);
    end if;
    if not exists (select 1 from pg_policies where tablename = 'events' and policyname = 'Gym owners can update their events') then
        create policy "Gym owners can update their events" on public.events for update using (
            gym_id is null or exists (select 1 from public.gyms where id = events.gym_id and owner_id = auth.uid())
        );
    end if;
    if not exists (select 1 from pg_policies where tablename = 'events' and policyname = 'Gym owners can delete their events') then
        create policy "Gym owners can delete their events" on public.events for delete using (
            gym_id is null or exists (select 1 from public.gyms where id = events.gym_id and owner_id = auth.uid())
        );
    end if;

    if not exists (select 1 from pg_policies where tablename = 'event_attendees' and policyname = 'Event attendees are viewable by everyone') then
        create policy "Event attendees are viewable by everyone" on public.event_attendees for select using (true);
    end if;
    if not exists (select 1 from pg_policies where tablename = 'event_attendees' and policyname = 'Users can RSVP to events') then
        create policy "Users can RSVP to events" on public.event_attendees for insert with check (auth.uid() = user_id);
    end if;
    if not exists (select 1 from pg_policies where tablename = 'event_attendees' and policyname = 'Users can cancel their RSVP') then
        create policy "Users can cancel their RSVP" on public.event_attendees for delete using (auth.uid() = user_id);
    end if;
end $$;

-- 6. Storage bucket for progress photos
insert into storage.buckets (id, name, public)
values ('progress_photos', 'progress_photos', true)
on conflict (id) do nothing;

drop policy if exists "Progress photos are publicly accessible" on storage.objects;
create policy "Progress photos are publicly accessible" on storage.objects for select using ( bucket_id = 'progress_photos' );

drop policy if exists "Authenticated users can upload progress photos" on storage.objects;
create policy "Authenticated users can upload progress photos" on storage.objects for insert with check ( bucket_id = 'progress_photos' and auth.role() = 'authenticated' );

drop policy if exists "Authenticated users can update progress photos" on storage.objects;
create policy "Authenticated users can update progress photos" on storage.objects for update using ( bucket_id = 'progress_photos' and auth.role() = 'authenticated' );

-- 7. Backfill exercises.category from target_muscle where null
update public.exercises set category = lower(target_muscle) where category is null and target_muscle is not null;