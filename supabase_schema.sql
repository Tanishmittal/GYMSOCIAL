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
  is_trainer boolean default false,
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
  post_id uuid references public.posts(id) not null,
  user_id uuid references public.profiles(id) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (post_id, user_id)
);

create table public.post_comments (
  id uuid default uuid_generate_v4() primary key,
  post_id uuid references public.posts(id) not null,
  author_id uuid references public.profiles(id) not null,
  content text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table public.stories (
    id uuid default uuid_generate_v4() primary key,
    user_id uuid references public.profiles(id) not null,
    image_url text not null,
    expires_at timestamp with time zone default timezone('utc'::text, now() + interval '24 hours') not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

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
  class_id uuid references public.gym_classes(id) not null,
  user_id uuid references public.profiles(id) not null,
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

-- 4. Training & Analytics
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
alter table public.posts enable row level security;
alter table public.gyms enable row level security;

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
