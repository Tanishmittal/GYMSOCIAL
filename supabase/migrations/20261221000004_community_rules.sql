begin;
create table public.community_acceptances (
    user_id uuid not null references auth.users(id) on delete cascade,
    version integer not null,
    accepted_at timestamptz not null default now(),
    primary key (user_id, version)
);
alter table public.community_acceptances enable row level security;
revoke all on public.community_acceptances from public, anon, authenticated;
grant select, insert (user_id, version) on public.community_acceptances to authenticated;
create policy "Read own agreement" on public.community_acceptances
    for select to authenticated using (user_id = auth.uid());
create policy "Accept current rules" on public.community_acceptances
    for insert to authenticated with check (user_id = auth.uid() and version = 1);

create function public.accepted_community_rules() returns boolean
language sql stable security invoker set search_path = '' as $$
    select exists (select 1 from public.community_acceptances where user_id = auth.uid() and version = 1)
$$;
revoke all on function public.accepted_community_rules() from public, anon;
grant execute on function public.accepted_community_rules() to authenticated;

-- Keep existing ownership, moderation and blocking policies in force.
do $$
declare
    target text;
begin
    foreach target in array array['profiles','posts','post_comments','stories','messages','gym_reviews','gyms'] loop
        execute format('create policy "Agreement before publishing" on public.%I as restrictive
            for insert to authenticated with check ((select public.accepted_community_rules()))', target);
        execute format('create policy "Agreement before editing" on public.%I as restrictive
            for update to authenticated using (true) with check ((select public.accepted_community_rules()))', target);
    end loop;
end $$;
create policy "Agreement before uploading" on storage.objects as restrictive for insert to authenticated
    with check (bucket_id not in ('avatars','posts','stories','chat-media','gyms','progress','progress_photos')
        or (select public.accepted_community_rules()));
create policy "Agreement before replacing media" on storage.objects as restrictive for update to authenticated
    using (true) with check (bucket_id not in ('avatars','posts','stories','chat-media','gyms','progress','progress_photos')
        or (select public.accepted_community_rules()));

-- An upsert reading excluded.dob would otherwise require SELECT on everyone's DOB.
create or replace function public.finish_profile(p_profile jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
    if auth.uid() is null or (p_profile->>'id')::uuid is distinct from auth.uid() then
        raise exception 'Sign in again to finish setup';
    end if;
    if not public.accepted_community_rules() then
        raise exception 'Accept the community rules before creating a profile';
    end if;
    if nullif(btrim(p_profile->>'username'), '') is null
       or nullif(btrim(p_profile->>'full_name'), '') is null
       or (p_profile->>'dob') is null
       or (p_profile->>'dob')::date > current_date - interval '13 years' then
        raise exception 'Check your name, username and date of birth';
    end if;
    insert into public.profiles as p(id, full_name, username, avatar_url, age, dob)
    values (auth.uid(), p_profile->>'full_name', p_profile->>'username', p_profile->>'avatar_url',
            extract(year from age((p_profile->>'dob')::date))::int, (p_profile->>'dob')::date)
    on conflict (id) do update set full_name = excluded.full_name, username = excluded.username,
        avatar_url = coalesce(excluded.avatar_url, p.avatar_url), age = excluded.age, dob = excluded.dob;
end $$;
revoke all on function public.finish_profile(jsonb) from public, anon;
grant execute on function public.finish_profile(jsonb) to authenticated;
commit;
