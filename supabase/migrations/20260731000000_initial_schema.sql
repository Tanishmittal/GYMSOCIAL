-- Initial Schema Migration for GymSocial

-- Enable UUID extension in extensions schema if needed
create extension if not exists "uuid-ossp" with schema extensions;

-- 1. Profiles & Social Graph
create table if not exists public.profiles (
  id uuid references auth.users not null primary key,
  username text unique,
  full_name text,
  avatar_url text,
  bio text,
  title text default 'Gym Enthusiast',
  is_verified boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.followers (
  id uuid default gen_random_uuid() primary key,
  follower_id uuid references public.profiles(id) not null,
  following_id uuid references public.profiles(id) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(follower_id, following_id)
);

create table if not exists public.user_blocks (
  blocker_id uuid references public.profiles(id) not null,
  blocked_id uuid references public.profiles(id) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (blocker_id, blocked_id)
);

create table if not exists public.reports (
    id uuid default gen_random_uuid() primary key,
    reporter_id uuid references public.profiles(id) not null,
    target_type text check (target_type in ('post', 'profile', 'comment')),
    target_id uuid not null,
    reason text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Gyms & Business
create table if not exists public.gyms (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  description text,
  image_url text,
  rating float default 0,
  location point,
  address text,
  config jsonb,
  owner_id uuid references public.profiles(id),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Ensure owner_id column exists
do $$ 
begin 
    if not exists (select 1 from information_schema.columns where table_name = 'gyms' and column_name = 'owner_id') then 
        alter table public.gyms add column owner_id uuid references public.profiles(id); 
    end if; 
end $$;

create table if not exists public.gym_amenities (
    id uuid default gen_random_uuid() primary key,
    gym_id uuid references public.gyms(id) not null,
    name text not null,
    icon text
);

create table if not exists public.gym_plans (
    id uuid default gen_random_uuid() primary key,
    gym_id uuid references public.gyms(id) not null,
    name text not null,
    price float not null,
    features text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.gym_classes (
  id uuid default gen_random_uuid() primary key,
  gym_id uuid references public.gyms(id) not null,
  instructor_id uuid references public.profiles(id), 
  name text not null,
  description text,
  start_time timestamp with time zone not null,
  duration_minutes int default 60,
  capacity int default 20,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.bookings (
  id uuid default gen_random_uuid() primary key,
  class_id uuid references public.gym_classes(id),
  trainer_id uuid references public.profiles(id),
  user_id uuid references public.profiles(id) not null,
  booking_date date,
  status text check (status in ('confirmed', 'pending', 'cancelled')) default 'confirmed',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.gym_reviews (
    id uuid default gen_random_uuid() primary key,
    gym_id uuid references public.gyms(id) not null,
    user_id uuid references public.profiles(id) not null,
    rating int check (rating >= 1 and rating <= 5),
    content text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.gym_followers (
  gym_id uuid references public.gyms(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  created_at timestamptz default now(),
  primary key (gym_id, user_id)
);

create table if not exists public.gym_members (
  id uuid default gen_random_uuid() primary key,
  gym_id uuid references public.gyms(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  role text default 'member' check (role in ('member', 'admin')),
  status text default 'pending' check (status in ('pending', 'active', 'rejected')),
  created_at timestamptz default now(),
  unique(gym_id, user_id)
);

-- 3. Feed & Content
create table if not exists public.posts (
  id uuid default gen_random_uuid() primary key,
  author_id uuid references public.profiles(id) not null,
  gym_id uuid references public.gyms(id),
  content text,
  image_url text,
  location text,
  stats jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.post_likes (
  post_id uuid references public.posts(id) not null,
  user_id uuid references public.profiles(id) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (post_id, user_id)
);

create table if not exists public.post_comments (
  id uuid default gen_random_uuid() primary key,
  post_id uuid references public.posts(id) not null,
  author_id uuid references public.profiles(id) not null,
  content text not null,
  parent_id uuid references public.post_comments(id) on delete cascade,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.comment_likes (
  comment_id uuid references public.post_comments(id) not null,
  user_id uuid references public.profiles(id) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (comment_id, user_id)
);

create table if not exists public.stories (
    id uuid default gen_random_uuid() primary key,
    user_id uuid references public.profiles(id) not null,
    image_url text not null,
    expires_at timestamp with time zone default timezone('utc'::text, now() + interval '24 hours') not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Training & Experts
create table if not exists public.trainers (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  specialty text,
  rating numeric default 5.0,
  experience_years int,
  bio text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(user_id)
);

-- Discovery View
drop view if exists public.v_discovery_people;
create view public.v_discovery_people as
select 
    p.id, 
    p.full_name, 
    p.username, 
    p.avatar_url,
    p.is_verified,
    t.specialty,
    t.rating,
    (t.user_id is not null) as is_trainer
from public.profiles p
left join public.trainers t on p.id = t.user_id;

create table if not exists public.exercises (
    id uuid default gen_random_uuid() primary key,
    name text not null,
    target_muscle text,
    equipment_type text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.routines (
    id uuid default gen_random_uuid() primary key,
    creator_id uuid references public.profiles(id) not null,
    name text not null,
    description text, 
    structure jsonb,
    is_public boolean default true,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.workout_sessions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) not null,
  gym_id uuid references public.gyms(id),
  title text default 'Workout',
  duration interval,
  started_at timestamp with time zone default timezone('utc'::text, now()) not null,
  ended_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.exercise_logs (
  id uuid default gen_random_uuid() primary key,
  session_id uuid references public.workout_sessions(id) not null,
  exercise_id uuid references public.exercises(id),
  exercise_name text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.sets (
  id uuid default gen_random_uuid() primary key,
  log_id uuid references public.exercise_logs(id) not null,
  weight float,
  reps int,
  rpe float,
  is_pr boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.user_achievements (
    id uuid default gen_random_uuid() primary key,
    user_id uuid references public.profiles(id) not null,
    badge_type text not null,
    unlocked_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.daily_metrics (
    id uuid default gen_random_uuid() primary key,
    user_id uuid references public.profiles(id) not null,
    log_date date default CURRENT_DATE,
    water_intake int default 0,
    steps int default 0,
    calories_burned float default 0,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    unique(user_id, log_date)
);

-- 5. Messaging & Notifications
create table if not exists public.messages (
    id uuid default gen_random_uuid() primary key,
    sender_id uuid references public.profiles(id) not null,
    receiver_id uuid references public.profiles(id) not null,
    content text not null,
    is_read boolean default false,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.notifications (
    id uuid default gen_random_uuid() primary key,
    user_id uuid references public.profiles(id) not null,
    type text not null,
    message text not null,
    data jsonb,
    is_read boolean default false,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 6. Fitness Goals & Nutrition & Schedules
create table if not exists public.user_goals (
    id uuid default gen_random_uuid() primary key,
    user_id uuid references public.profiles(id) not null,
    goal_type text not null,
    exercise_name text,
    target_value float not null,
    current_value float default 0,
    unit text,
    history jsonb default '[]'::jsonb,
    is_completed boolean default false,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.nutrition_logs (
    id uuid default gen_random_uuid() primary key,
    user_id uuid references public.profiles(id) not null,
    name text not null,
    calories int default 0,
    protein float default 0,
    carbs float default 0,
    fats float default 0,
    meal_type text,
    logged_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.user_schedules (
    id uuid default gen_random_uuid() primary key,
    user_id uuid references public.profiles(id) not null,
    day_index int not null check (day_index >= 0 and day_index <= 6),
    routine_id uuid references public.routines(id),
    activity_name text,
    ex_label text,
    ex_muscles text,
    ex_icon text,
    ex_details text[],
    nut_label text,
    nut_calories int,
    nut_protein int,
    nut_icon text,
    nut_details text[],
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    unique(user_id, day_index)
);

-- 7. Enable RLS on Tables
alter table public.profiles enable row level security;
alter table public.bookings enable row level security;
alter table public.stories enable row level security;
alter table public.comment_likes enable row level security;
alter table public.user_goals enable row level security;
alter table public.nutrition_logs enable row level security;
alter table public.user_schedules enable row level security;
alter table public.gym_followers enable row level security;
alter table public.gym_members enable row level security;

-- 8. Policies
drop policy if exists "Posts are viewable by everyone" on public.posts;
create policy "Posts are viewable by everyone" on public.posts for select using (true);

drop policy if exists "Users can create posts" on public.posts;
create policy "Users can create posts" on public.posts for insert with check (auth.uid() = author_id);

drop policy if exists "Users can update own posts" on public.posts;
create policy "Users can update own posts" on public.posts for update using (auth.uid() = author_id);

drop policy if exists "Users can delete own posts" on public.posts;
create policy "Users can delete own posts" on public.posts for delete using (auth.uid() = author_id);

drop policy if exists "Likes are viewable by everyone" on public.post_likes;
create policy "Likes are viewable by everyone" on public.post_likes for select using (true);

drop policy if exists "Users can like posts" on public.post_likes;
create policy "Users can like posts" on public.post_likes for insert with check (auth.uid() = user_id);

drop policy if exists "Users can unlike posts" on public.post_likes;
create policy "Users can unlike posts" on public.post_likes for delete using (auth.uid() = user_id);

drop policy if exists "Comments are viewable by everyone" on public.post_comments;
create policy "Comments are viewable by everyone" on public.post_comments for select using (true);

drop policy if exists "Users can post comments" on public.post_comments;
create policy "Users can post comments" on public.post_comments for insert with check (auth.uid() = author_id);

drop policy if exists "Users can update own comments" on public.post_comments;
create policy "Users can update own comments" on public.post_comments for update using (auth.uid() = author_id);

drop policy if exists "Users can delete own comments" on public.post_comments;
create policy "Users can delete own comments" on public.post_comments for delete using (auth.uid() = author_id);

drop policy if exists "Comment likes are viewable by everyone" on public.comment_likes;
create policy "Comment likes are viewable by everyone" on public.comment_likes for select using (true);

drop policy if exists "Users can like comments" on public.comment_likes;
create policy "Users can like comments" on public.comment_likes for insert with check (auth.uid() = user_id);

drop policy if exists "Users can unlike comments" on public.comment_likes;
create policy "Users can unlike comments" on public.comment_likes for delete using (auth.uid() = user_id);

drop policy if exists "Stories are viewable by everyone" on public.stories;
create policy "Stories are viewable by everyone" on public.stories for select using (true);

drop policy if exists "Users can create stories" on public.stories;
create policy "Users can create stories" on public.stories for insert with check (auth.uid() = user_id);

drop policy if exists "Users can delete own stories" on public.stories;
create policy "Users can delete own stories" on public.stories for delete using (auth.uid() = user_id);

-- Gym Policies
drop policy if exists "Gyms are viewable by everyone" on public.gyms;
create policy "Gyms are viewable by everyone" on public.gyms for select using (true);

drop policy if exists "Gym owners can update their gyms" on public.gyms;
create policy "Gym owners can update their gyms" on public.gyms for update using (auth.uid() = owner_id);

drop policy if exists "Gym owners can delete their gyms" on public.gyms;
create policy "Gym owners can delete their gyms" on public.gyms for delete using (auth.uid() = owner_id);

drop policy if exists "Authenticated users can create gyms" on public.gyms;
create policy "Authenticated users can create gyms" on public.gyms for insert with check (auth.uid() IS NOT NULL);

drop policy if exists "Gym amenities are viewable by everyone" on public.gym_amenities;
create policy "Gym amenities are viewable by everyone" on public.gym_amenities for select using (true);

drop policy if exists "Authenticated users can add gym amenities" on public.gym_amenities;
create policy "Authenticated users can add gym amenities" on public.gym_amenities for insert with check (auth.uid() IS NOT NULL);

drop policy if exists "Gym plans are viewable by everyone" on public.gym_plans;
create policy "Gym plans are viewable by everyone" on public.gym_plans for select using (true);

drop policy if exists "Authenticated users can add gym plans" on public.gym_plans;
create policy "Authenticated users can add gym plans" on public.gym_plans for insert with check (auth.uid() IS NOT NULL);

drop policy if exists "Gym classes are viewable by everyone" on public.gym_classes;
create policy "Gym classes are viewable by everyone" on public.gym_classes for select using (true);

drop policy if exists "Gym reviews are viewable by everyone" on public.gym_reviews;
create policy "Gym reviews are viewable by everyone" on public.gym_reviews for select using (true);

drop policy if exists "Users can submit reviews" on public.gym_reviews;
create policy "Users can submit reviews" on public.gym_reviews for insert with check (auth.uid() = user_id);

drop policy if exists "Users can update own reviews" on public.gym_reviews;
create policy "Users can update own reviews" on public.gym_reviews for update using (auth.uid() = user_id);

drop policy if exists "Users can view own bookings" on public.bookings;
create policy "Users can view own bookings" on public.bookings for select using (auth.uid() = user_id);

drop policy if exists "Users can create bookings" on public.bookings;
create policy "Users can create bookings" on public.bookings for insert with check (auth.uid() = user_id);

-- Profile Policies
drop policy if exists "Public profiles are viewable by everyone" on public.profiles;
create policy "Public profiles are viewable by everyone" on public.profiles for select using (true);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile" on public.profiles for insert with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);

-- Gym followers & members policies
drop policy if exists "Anyone can view gym followers" on public.gym_followers;
create policy "Anyone can view gym followers" on public.gym_followers for select using (true);

drop policy if exists "Users can follow gyms" on public.gym_followers;
create policy "Users can follow gyms" on public.gym_followers for insert with check (auth.uid() = user_id);

drop policy if exists "Users can unfollow gyms" on public.gym_followers;
create policy "Users can unfollow gyms" on public.gym_followers for delete using (auth.uid() = user_id);

drop policy if exists "Anyone can view active members" on public.gym_members;
create policy "Anyone can view active members" on public.gym_members for select using (status = 'active' OR auth.uid() = user_id);

drop policy if exists "Users can request to join" on public.gym_members;
create policy "Users can request to join" on public.gym_members for insert with check (auth.uid() = user_id AND status = 'pending');

drop policy if exists "Gym owners can manage members" on public.gym_members;
create policy "Gym owners can manage members" on public.gym_members for update using (
  exists (
    select 1 from public.gyms where id = gym_members.gym_id and owner_id = auth.uid()
  )
);

drop policy if exists "Gym owners can remove members" on public.gym_members;
create policy "Gym owners can remove members" on public.gym_members for delete using (
  auth.uid() = user_id OR
  exists (
    select 1 from public.gyms where id = gym_members.gym_id and owner_id = auth.uid()
  )
);

-- User goals, nutrition, schedules policies
drop policy if exists "Users can manage their own goals" on public.user_goals;
create policy "Users can manage their own goals" on public.user_goals for all using (auth.uid() = user_id);

drop policy if exists "Users can manage their own nutrition" on public.nutrition_logs;
create policy "Users can manage their own nutrition" on public.nutrition_logs for all using (auth.uid() = user_id);

drop policy if exists "Users can manage their own schedules" on public.user_schedules;
create policy "Users can manage their own schedules" on public.user_schedules for all using (auth.uid() = user_id);

-- 9. Functions and Triggers
create or replace function public.handle_new_user() 
returns trigger as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url');
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.seed_user_schedule(target_user_id uuid)
returns void as $$
begin
  insert into public.user_schedules 
    (user_id, day_index, ex_label, ex_muscles, ex_icon, ex_details, nut_label, nut_calories, nut_protein, nut_icon, nut_details)
  values 
    (target_user_id, 0, 'Push Day', 'Chest, Shoulders, Triceps', 'bolt.fill', ARRAY['Bench Press 3x10', 'Shoulder Press 3x12', 'Tricep Pushdowns 3x15'], 'Bulk', 2800, 180, 'flame.fill', ARRAY['High carb', 'Post-workout protein shake']),
    (target_user_id, 1, 'Pull Day', 'Back, Biceps', 'arrow.down.circle.fill', ARRAY['Deadlifts 3x5', 'Pull-ups 3xMAX', 'Hammer Curls 3x12'], 'Bulk', 2800, 180, 'flame.fill', ARRAY['High carb', 'Creatine 5g']),
    (target_user_id, 2, 'Leg Day', 'Quads, Hams, Calves', 'figure.run', ARRAY['Squats 3x10', 'Leg Press 3x12', 'Calf Raises 4x20'], 'Bulk', 3000, 180, 'flame.fill', ARRAY['Highest calories', 'Heavy breakfast']),
    (target_user_id, 3, 'Rest Day', 'Recovery', 'moon.fill', ARRAY['Active recovery walk', 'Mobility work', 'Foam rolling'], 'Maintenance', 2200, 150, 'leaf.fill', ARRAY['Intermittent fasting', 'Hydration focus']),
    (target_user_id, 4, 'Push Day (B)', 'Shoulder Focus', 'bolt.fill', ARRAY['Overhead Press 3x10', 'Incline DB Press 3x12', 'Lateral Raises 4x15'], 'Bulk', 2800, 180, 'flame.fill', ARRAY['High carb', 'Intra-workout EAAs']),
    (target_user_id, 5, 'Pull Day (B)', 'Thickness Focus', 'dumbbell.fill', ARRAY['Barbell Rows 3x8', 'Face Pulls 4x15', 'EZ Bar Curls 3x12'], 'Bulk', 2800, 180, 'flame.fill', ARRAY['Moderate carbs', 'Focus on whole foods']),
    (target_user_id, 6, 'Active Recovery', 'Full Body Mobility', 'heart.fill', ARRAY['Yoga 30min', 'Walking 5k steps', 'Light swimming'], 'Cut', 2000, 160, 'carrot.fill', ARRAY['Low carb', 'High volume veggies'])
  on conflict (user_id, day_index) do update set
    ex_label = EXCLUDED.ex_label,
    ex_muscles = EXCLUDED.ex_muscles,
    ex_icon = EXCLUDED.ex_icon,
    ex_details = EXCLUDED.ex_details,
    nut_label = EXCLUDED.nut_label,
    nut_calories = EXCLUDED.nut_calories,
    nut_protein = EXCLUDED.nut_protein,
    nut_icon = EXCLUDED.nut_icon,
    nut_details = EXCLUDED.nut_details;
end;
$$ language plpgsql security definer;

create or replace function delete_gym_cascade(target_gym_id uuid)
returns void
language plpgsql
security definer
as $$
begin
  if not exists (select 1 from public.gyms where id = target_gym_id and (owner_id = auth.uid() or owner_id is null)) then
     if not exists (select 1 from public.gyms where id = target_gym_id and owner_id = auth.uid()) then
        raise exception 'Not authorized to delete this gym';
     end if;
  end if;

  delete from public.bookings 
  where class_id in (select id from public.gym_classes where gym_id = target_gym_id);

  delete from public.gym_classes where gym_id = target_gym_id;
  delete from public.gym_plans where gym_id = target_gym_id;
  delete from public.gym_amenities where gym_id = target_gym_id;
  delete from public.gym_reviews where gym_id = target_gym_id;

  update public.workout_sessions set gym_id = null where gym_id = target_gym_id;

  delete from public.gyms where id = target_gym_id;
end;
$$;

-- 10. Storage Bucket Setup
insert into storage.buckets (id, name, public)
values ('gyms', 'gyms', true)
on conflict (id) do nothing;

drop policy if exists "Gym images are publicly accessible" on storage.objects;
create policy "Gym images are publicly accessible" on storage.objects for select using ( bucket_id = 'gyms' );

drop policy if exists "Authenticated users can upload gym images" on storage.objects;
create policy "Authenticated users can upload gym images" on storage.objects for insert with check ( bucket_id = 'gyms' and auth.role() = 'authenticated' );

drop policy if exists "Authenticated users can update gym images" on storage.objects;
create policy "Authenticated users can update gym images" on storage.objects for update using ( bucket_id = 'gyms' );
