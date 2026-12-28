-- Add latitude and longitude columns to gyms for distance-based sorting.
alter table public.gyms
    add column if not exists latitude double precision,
    add column if not exists longitude double precision;

-- Update publish_gym RPC to persist map_url, latitude, and longitude atomically.
create or replace function public.publish_gym(p_gym jsonb, p_amenities text[], p_plans jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
    gym uuid;
    plan jsonb;
begin
    if auth.uid() is null then raise exception 'Sign in required'; end if;
    insert into public.gyms(name, description, address, map_url, latitude, longitude, image_url, membership_timezone, config, owner_id)
    values (
        nullif(btrim(p_gym->>'name'), ''),
        p_gym->>'description',
        p_gym->>'address',
        nullif(btrim(p_gym->>'map_url'), ''),
        case when nullif(p_gym->>'latitude', '') is not null then (p_gym->>'latitude')::double precision else null end,
        case when nullif(p_gym->>'longitude', '') is not null then (p_gym->>'longitude')::double precision else null end,
        p_gym->>'image_url',
        p_gym->>'membership_timezone',
        p_gym->'config',
        auth.uid()
    )
    returning id into gym;

    insert into public.gym_amenities(gym_id, name) select gym, unnest(p_amenities);
    for plan in select value from jsonb_array_elements(p_plans) loop
        if nullif(btrim(plan->>'name'), '') is null
           or coalesce(plan->>'price', '') !~ '^[0-9]+([.][0-9]{1,2})?$' then
            raise exception 'Each plan needs a name and a non-negative price with up to two decimal places.';
        end if;
        insert into public.gym_plans(gym_id, name, price, features)
        values (gym, plan->>'name', (plan->>'price')::numeric, plan->>'features');
    end loop;
    return gym;
end $$;
revoke all on function public.publish_gym(jsonb,text[],jsonb) from public, anon;
grant execute on function public.publish_gym(jsonb,text[],jsonb) to authenticated;
