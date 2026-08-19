-- Migration: Create saved_posts table and RLS policies
create table if not exists public.saved_posts (
  post_id uuid references public.posts(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (post_id, user_id)
);

alter table public.saved_posts enable row level security;

do $$ 
begin
  if not exists (select 1 from pg_policies where policyname = 'Saved posts are viewable by owner' and tablename = 'saved_posts') then
    create policy "Saved posts are viewable by owner" on public.saved_posts for select using (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'Users can save posts' and tablename = 'saved_posts') then
    create policy "Users can save posts" on public.saved_posts for insert with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'Users can unsave posts' and tablename = 'saved_posts') then
    create policy "Users can unsave posts" on public.saved_posts for delete using (auth.uid() = user_id);
  end if;
end $$;
