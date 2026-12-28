-- Add optional map_url column to gyms so owners can store a street address and a direct map link separately.
alter table public.gyms
    add column if not exists map_url text;

-- Update publish_gym RPC to persist map_url atomically on gym creation.
create or replace function public.publish_gym(p_gym jsonb, p_amenities text[], p_plans jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
    gym uuid;
    plan jsonb;
begin
    if auth.uid() is null then raise exception 'Sign in required'; end if;
    insert into public.gyms(name, description, address, map_url, image_url, membership_timezone, config, owner_id)
    values (
        nullif(btrim(p_gym->>'name'), ''),
        p_gym->>'description',
        p_gym->>'address',
        nullif(btrim(p_gym->>'map_url'), ''),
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
