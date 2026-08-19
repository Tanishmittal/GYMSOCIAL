-- Migration: Enable RLS and add policies for followers table
alter table public.followers enable row level security;

do $$ 
begin
  if not exists (select 1 from pg_policies where policyname = 'Followers are viewable by everyone' and tablename = 'followers') then
    create policy "Followers are viewable by everyone" on public.followers for select using (true);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'Users can follow other users' and tablename = 'followers') then
    create policy "Users can follow other users" on public.followers for insert with check (auth.uid() = follower_id);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'Users can unfollow users' and tablename = 'followers') then
    create policy "Users can unfollow users" on public.followers for delete using (auth.uid() = follower_id);
  end if;
end $$;
