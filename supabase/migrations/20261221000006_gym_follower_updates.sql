begin;

-- A gym identity is distinct from tagging a location on a personal post.
create policy "Gym owners publish gym posts" on public.posts as restrictive
    for insert to authenticated with check (gym_id is null or exists (
        select 1 from public.gyms g where g.id = gym_id and g.owner_id = auth.uid() and author_id = auth.uid()
    ));
create policy "Gym owners edit gym posts" on public.posts as restrictive
    for update to authenticated using (true) with check (gym_id is null or exists (
        select 1 from public.gyms g where g.id = gym_id and g.owner_id = auth.uid() and author_id = auth.uid()
    ));
create policy "Gym owners publish events" on public.events as restrictive
    for insert to authenticated with check (gym_id is null or (
        public.accepted_community_rules() and exists (
            select 1 from public.gyms g where g.id = gym_id and g.owner_id = auth.uid()
        )
    ));
create policy "Gym owners edit events" on public.events as restrictive
    for update to authenticated using (true) with check (gym_id is null or (
        public.accepted_community_rules() and exists (
            select 1 from public.gyms g where g.id = gym_id and g.owner_id = auth.uid()
        )
    ));

create function public.notify_gym_followers() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
    gym_name text;
    owner uuid;
    notice text;
    payload jsonb;
begin
    select g.name, g.owner_id into gym_name, owner from public.gyms g where g.id = new.gym_id;
    if owner is null or auth.uid() is distinct from owner then return new; end if;
    if tg_table_name = 'posts' then
        if new.author_id is distinct from owner then return new; end if;
        notice := gym_name || ' shared an update.';
        payload := jsonb_build_object('type','gym_post','gymId',new.gym_id,'postId',new.id);
    else
        if new.starts_at <= now() then return new; end if;
        if tg_op = 'UPDATE' then
            if row(new.title,new.starts_at,new.ends_at,new.location)
                is not distinct from row(old.title,old.starts_at,old.ends_at,old.location) then return new; end if;
            notice := gym_name || ' updated the event ' || left(new.title, 100);
        else
            notice := gym_name || ' announced ' || left(new.title, 100);
        end if;
        payload := jsonb_build_object('type','gym_event','gymId',new.gym_id,'eventId',new.id);
    end if;

    insert into public.notifications(user_id,type,message,data,is_read)
        select f.user_id,'system',notice,payload,false from public.gym_followers f
        where f.gym_id = new.gym_id and f.user_id <> owner
          and not exists (select 1 from public.muted_users m where m.user_id = f.user_id and m.muted_user_id = owner)
          and not exists (select 1 from public.user_blocks b
              where (b.blocker_id = owner and b.blocked_id = f.user_id)
                 or (b.blocker_id = f.user_id and b.blocked_id = owner));
    return new;
end $$;
revoke all on function public.notify_gym_followers() from public,anon,authenticated;
create trigger notify_followers_of_gym_post after insert on public.posts
    for each row when (new.gym_id is not null) execute function public.notify_gym_followers();
create trigger notify_followers_of_gym_event after insert or update of title, starts_at, ends_at, location on public.events
    for each row when (new.gym_id is not null) execute function public.notify_gym_followers();
commit;
