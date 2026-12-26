begin;
alter table public.challenges
    add column creator_id uuid references auth.users(id) on delete cascade,
    add column gym_id uuid references public.gyms(id) on delete cascade,
    add column gym_name text;

-- Only the publishing function may assign authorship and gym attribution.
revoke insert on public.challenges from public, anon, authenticated;
create function public.publish_arena_challenge(p_title text, p_description text, p_days integer, p_gym uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
    actor uuid := auth.uid();
    gym_label text;
    created uuid;
begin
    if actor is null or public.accepted_community_rules() is not true then
        raise insufficient_privilege using message = 'Accept community guidelines before publishing';
    end if;
    if p_gym is not null then
        select name into gym_label from public.gyms where id = p_gym and owner_id = actor;
        if not found then raise insufficient_privilege using message = 'Only the gym owner can publish for this gym'; end if;
    end if;
    if nullif(btrim(p_title), '') is null or length(p_title) > 100 or length(p_description) > 500
        or p_days is null or p_days not between 1 and 365 then
        raise exception 'Check challenge name, description and duration';
    end if;
    insert into public.challenges(creator_id, gym_id, gym_name, title, description, total_days, start_date, end_date)
    values(actor, p_gym, gym_label, btrim(p_title), btrim(p_description), p_days, current_date, current_date + (p_days - 1))
    returning id into created;
    return created;
end $$;
revoke all on function public.publish_arena_challenge(text,text,integer,uuid) from public, anon;
grant execute on function public.publish_arena_challenge(text,text,integer,uuid) to authenticated;

create policy "Arena events require an owned gym" on public.events as restrictive
    for insert to authenticated with check (
        public.accepted_community_rules() and exists (
            select 1 from public.gyms g where g.id = gym_id and g.owner_id = auth.uid()
        )
    );
commit;
