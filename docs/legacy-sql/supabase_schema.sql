-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. Profiles & Social Graph
create table public.profiles (
  id uuid references auth.users not null primary key,
  username text unique,
  full_name text,
  avatar_url text,
  bio text,
  title text default 'Gym Enthusiast',
  is_verified boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table public.followers (
  id uuid default uuid_generate_v4() primary key,
  follower_id uuid references public.profiles(id) not null,
  following_id uuid references public.profiles(id) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(follower_id, following_id)
);

create table public.user_blocks (
  blocker_id uuid references public.profiles(id) not null,
  blocked_id uuid references public.profiles(id) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (blocker_id, blocked_id)
);

create table public.reports (
    id uuid default uuid_generate_v4() primary key,
    reporter_id uuid references public.profiles(id) not null,
    target_type text check (target_type in ('post', 'profile', 'comment')),
    target_id uuid not null,
    reason text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Feed & Content
create table public.posts (
  id uuid default uuid_generate_v4() primary key,
  author_id uuid references public.profiles(id) not null,
  content text,
  image_url text,
  location text,
  stats jsonb, -- e.g. [{"label": "Bench Press", "value": "100kg"}]
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table public.post_likes (
  post_id uuid references public.posts(id) on delete cascade not null,
  user_id uuid references public.profiles(id) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (post_id, user_id)
);

create table public.post_comments (
  id uuid default uuid_generate_v4() primary key,
  post_id uuid references public.posts(id) on delete cascade not null,
  author_id uuid references public.profiles(id) not null,
  content text not null,
  parent_id uuid references public.post_comments(id) on delete cascade,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table public.comment_likes (
  comment_id uuid references public.post_comments(id) on delete cascade not null,
  user_id uuid references public.profiles(id) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (comment_id, user_id)
);

create table public.saved_posts (
  post_id uuid references public.posts(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (post_id, user_id)
);

alter table public.saved_posts enable row level security;
create policy "Saved posts are viewable by owner" on public.saved_posts for select using (auth.uid() = user_id);
create policy "Users can save posts" on public.saved_posts for insert with check (auth.uid() = user_id);
create policy "Users can unsave posts" on public.saved_posts for delete using (auth.uid() = user_id);

create table public.stories (
    id uuid default uuid_generate_v4() primary key,
    user_id uuid references public.profiles(id) not null,
    image_url text not null,
    expires_at timestamp with time zone default timezone('utc'::text, now() + interval '24 hours') not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.stories enable row level security;
create policy "Stories are viewable by everyone" on public.stories for select using (true);
create policy "Users can create stories" on public.stories for insert with check (auth.uid() = user_id);
create policy "Users can delete own stories" on public.stories for delete using (auth.uid() = user_id);

-- 3. Gyms & Business
create table public.gyms (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  description text,
  image_url text,
  rating float default 0,
  location point, -- Postgres native point type for lat/long
  address text,
  config jsonb, -- Opening hours, contact info used as flexible storage
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table public.gym_amenities (
    id uuid default uuid_generate_v4() primary key,
    gym_id uuid references public.gyms(id) not null,
    name text not null,
    icon text
);

create table public.gym_plans (
    id uuid default uuid_generate_v4() primary key,
    gym_id uuid references public.gyms(id) not null,
    name text not null,
    price float not null,
    features text, -- Could be JSON array or newline separated string
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table public.gym_classes (
  id uuid default uuid_generate_v4() primary key,
  gym_id uuid references public.gyms(id) not null,
  instructor_id uuid references public.profiles(id), 
  name text not null,
  description text,
  start_time timestamp with time zone not null,
  duration_minutes int default 60,
  capacity int default 20,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table public.bookings (
  id uuid default uuid_generate_v4() primary key,
  class_id uuid references public.gym_classes(id), -- Nullable for trainer bookings
  trainer_id uuid references public.profiles(id), -- New for trainer consultations
  user_id uuid references public.profiles(id) not null,
  booking_date date, -- Optional specific date
  status text check (status in ('confirmed', 'pending', 'cancelled')) default 'confirmed',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table public.gym_reviews (
    id uuid default uuid_generate_v4() primary key,
    gym_id uuid references public.gyms(id) not null,
    user_id uuid references public.profiles(id) not null,
    rating int check (rating >= 1 and rating <= 5),
    content text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Training & Experts
create table public.trainers (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  specialty text,
  rating numeric default 5.0,
  experience_years int,
  bio text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(user_id)
);

-- Discovery View (Aggregated flattened model for UI)
drop view if exists v_discovery_people;
create view v_discovery_people as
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

create table public.exercises (
    id uuid default uuid_generate_v4() primary key,
    name text not null,
    target_muscle text,
    equipment_type text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table public.routines (
    id uuid default uuid_generate_v4() primary key,
    creator_id uuid references public.profiles(id) not null,
    name text not null,
    description text, 
    structure jsonb, -- Complete workout structure stored as JSON for flexibility
    is_public boolean default true,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table public.workout_sessions (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) not null,
  gym_id uuid references public.gyms(id), -- Optional, where they worked out
  title text default 'Workout',
  duration interval,
  started_at timestamp with time zone default timezone('utc'::text, now()) not null,
  ended_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table public.exercise_logs (
  id uuid default uuid_generate_v4() primary key,
  session_id uuid references public.workout_sessions(id) not null,
  exercise_id uuid references public.exercises(id),
  exercise_name text, -- Fallback if exercise_id is null (custom exercise)
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table public.sets (
  id uuid default uuid_generate_v4() primary key,
  log_id uuid references public.exercise_logs(id) not null,
  weight float,
  reps int,
  rpe float,
  is_pr boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table public.user_achievements (
    id uuid default uuid_generate_v4() primary key,
    user_id uuid references public.profiles(id) not null,
    badge_type text not null,
    unlocked_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table public.daily_metrics (
    id uuid default uuid_generate_v4() primary key,
    user_id uuid references public.profiles(id) not null,
    log_date date default CURRENT_DATE,
    water_intake int default 0, -- in ml
    steps int default 0,
    calories_burned float default 0,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    unique(user_id, log_date)
);

-- 5. Messaging & Notifications
create table public.messages (
    id uuid default uuid_generate_v4() primary key,
    sender_id uuid references public.profiles(id) not null,
    receiver_id uuid references public.profiles(id) not null,
    content text not null,
    is_read boolean default false,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table public.notifications (
    id uuid default uuid_generate_v4() primary key,
    user_id uuid references public.profiles(id) not null,
    type text not null, -- 'like', 'comment', 'follow', 'system'
    message text not null,
    data jsonb, -- Deep link info
    is_read boolean default false,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 6. RLS Policies (Basic Setup - Secure by default)
alter table public.profiles enable row level security;
alter table public.bookings enable row level security;

-- Policies for Social Content
create policy "Posts are viewable by everyone" on public.posts for select using (true);
create policy "Users can create posts" on public.posts for insert with check (auth.uid() = author_id);
create policy "Users can update own posts" on public.posts for update using (auth.uid() = author_id);
create policy "Users can delete own posts" on public.posts for delete using (auth.uid() = author_id);

create policy "Likes are viewable by everyone" on public.post_likes for select using (true);
create policy "Users can like posts" on public.post_likes for insert with check (auth.uid() = user_id);
create policy "Users can unlike posts" on public.post_likes for delete using (auth.uid() = user_id);

create policy "Comments are viewable by everyone" on public.post_comments for select using (true);
create policy "Users can post comments" on public.post_comments for insert with check (auth.uid() = author_id);
create policy "Users can update own comments" on public.post_comments for update using (auth.uid() = author_id);
create policy "Users can delete own comments" on public.post_comments for delete using (auth.uid() = author_id);

alter table public.comment_likes enable row level security;
create policy "Comment likes are viewable by everyone" on public.comment_likes for select using (true);
create policy "Users can like comments" on public.comment_likes for insert with check (auth.uid() = user_id);
create policy "Users can unlike comments" on public.comment_likes for delete using (auth.uid() = user_id);

-- Policies for Gyms & Business
create policy "Gyms are viewable by everyone" on public.gyms for select using (true);
create policy "Gym owners can update their gyms" on public.gyms for update using (auth.uid() = owner_id);

create policy "Gym amenities are viewable by everyone" on public.gym_amenities for select using (true);
create policy "Gym plans are viewable by everyone" on public.gym_plans for select using (true);
create policy "Gym classes are viewable by everyone" on public.gym_classes for select using (true);

create policy "Gym reviews are viewable by everyone" on public.gym_reviews for select using (true);
create policy "Users can submit reviews" on public.gym_reviews for insert with check (auth.uid() = user_id);
create policy "Users can update own reviews" on public.gym_reviews for update using (auth.uid() = user_id);

create policy "Users can view own bookings" on public.bookings for select using (auth.uid() = user_id);
create policy "Users can create bookings" on public.bookings for insert with check (auth.uid() = user_id);

-- Public profiles are viewable by everyone
create policy "Public profiles are viewable by everyone" on public.profiles
  for select using (true);

-- Users can insert their own profile
create policy "Users can insert their own profile" on public.profiles
  for insert with check (auth.uid() = id);

-- Users can update own profile
create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);

-- trigger to create profile on signup
create or replace function public.handle_new_user() 
returns trigger as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 7. Fitness Goals
create table public.user_goals (
    id uuid default uuid_generate_v4() primary key,
    user_id uuid references public.profiles(id) not null,
    title text,
    goal_type text not null, -- 'strength', 'weight', 'muscle'
    exercise_name text, -- for strength goals
    start_value float default 0,
    target_value float not null,
    current_value float default 0,
    unit text, -- 'lbs', 'kg', '%', etc.
    history jsonb default '[]'::jsonb, -- Array of {date, value}
    is_completed boolean default false,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 8. Nutrition & Health
create table public.nutrition_logs (
    id uuid default uuid_generate_v4() primary key,
    user_id uuid references public.profiles(id) not null,
    name text not null,
    calories int default 0,
    protein float default 0,
    carbs float default 0,
    fats float default 0,
    meal_type text, -- 'breakfast', 'lunch', 'dinner', 'snack'
    logged_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 9. User Schedules
create table public.user_schedules (
    id uuid default uuid_generate_v4() primary key,
    user_id uuid references public.profiles(id) not null,
    day_index int not null check (day_index >= 0 and day_index <= 6),
    routine_id uuid references public.routines(id),
    activity_name text, -- fallback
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

-- Complete RLS Setup
alter table public.user_goals enable row level security;
alter table public.nutrition_logs enable row level security;
alter table public.user_schedules enable row level security;

-- Policies for Goals
create policy "Users can manage their own goals" on public.user_goals
    for all using (auth.uid() = user_id);

-- Policies for Nutrition
create policy "Users can manage their own nutrition" on public.nutrition_logs
    for all using (auth.uid() = user_id);

-- Policies for Schedules
create policy "Users can manage their own schedules" on public.user_schedules
    for all using (auth.uid() = user_id);

-- RPCs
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

-- 10. Storage Policies (Run in SQL Editor if buckets are created)
/*
-- avatars bucket
create policy "Avatar images are publicly accessible" on storage.objects for select using ( bucket_id = 'avatars' );
create policy "Users can upload their own avatar" on storage.objects for insert with check ( bucket_id = 'avatars' AND auth.role() = 'authenticated' );
create policy "Users can update their own avatar" on storage.objects for update using ( bucket_id = 'avatars' ) with check ( bucket_id = 'avatars' );

-- posts bucket
create policy "Post images are publicly accessible" on storage.objects for select using ( bucket_id = 'posts' );
create policy "Users can upload post images" on storage.objects for insert with check ( bucket_id = 'posts' AND auth.role() = 'authenticated' );

-- stories bucket
create policy "Stories are publicly accessible" on storage.objects for select using ( bucket_id = 'stories' );
create policy "Users can upload stories" on storage.objects for insert with check ( bucket_id = 'stories' AND auth.role() = 'authenticated' );

-- gyms bucket (Ensure this is run if not already present)
insert into storage.buckets (id, name, public)
values ('gyms', 'gyms', true)
on conflict (id) do nothing;

create policy "Gym images are publicly accessible" on storage.objects for select using ( bucket_id = 'gyms' );
create policy "Authenticated users can upload gym images" on storage.objects for insert with check ( bucket_id = 'gyms' and auth.role() = 'authenticated' );
create policy "Authenticated users can update gym images" on storage.objects for update using ( bucket_id = 'gyms' );

-- 11. Performance Indexes
create index if not exists idx_posts_created_at on public.posts (created_at desc);
create index if not exists idx_messages_participants on public.messages (sender_id, receiver_id);
create index if not exists idx_followers_lookup on public.followers (following_id, follower_id);
create index if not exists idx_post_comments_post_id on public.post_comments (post_id);
create index if not exists idx_post_likes_post_id on public.post_likes (post_id);
*/
