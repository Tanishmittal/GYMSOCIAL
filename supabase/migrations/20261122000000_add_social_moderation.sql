create table public.post_reports (
    reporter_id uuid not null references public.profiles(id) on delete cascade,
    post_id uuid not null references public.posts(id) on delete cascade,
    created_at timestamptz not null default now(),
    primary key (reporter_id, post_id)
);

alter table public.post_reports enable row level security;
revoke all on public.post_reports from public, anon, authenticated;
grant insert (reporter_id, post_id) on public.post_reports to authenticated;
grant select on public.post_reports to service_role;

create policy "Users can submit their own reports"
    on public.post_reports for insert to authenticated
    with check (reporter_id = (select auth.uid()));

create table public.muted_users (
    user_id uuid not null references public.profiles(id) on delete cascade,
    muted_user_id uuid not null references public.profiles(id) on delete cascade,
    created_at timestamptz not null default now(),
    primary key (user_id, muted_user_id),
    check (user_id <> muted_user_id)
);

alter table public.muted_users enable row level security;
revoke all on public.muted_users from public, anon, authenticated;
grant select, delete on public.muted_users to authenticated;
grant insert (user_id, muted_user_id) on public.muted_users to authenticated;

create policy "Users can read their own mutes"
    on public.muted_users for select to authenticated
    using (user_id = (select auth.uid()));

create policy "Users can add their own mutes"
    on public.muted_users for insert to authenticated
    with check (user_id = (select auth.uid()));

create policy "Users can remove their own mutes"
    on public.muted_users for delete to authenticated
    using (user_id = (select auth.uid()));
