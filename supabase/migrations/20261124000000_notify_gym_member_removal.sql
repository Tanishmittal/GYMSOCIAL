create or replace function public.notify_gym_member_removal()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    gym_name text;
    actor_id uuid := auth.uid();
begin
    if old.status is distinct from 'active' or actor_id is null or actor_id = old.user_id then
        return old;
    end if;

    select name into gym_name
    from public.gyms
    where id = old.gym_id and owner_id = actor_id;

    if not found then
        return old;
    end if;

    insert into public.notifications (user_id, type, message, data, is_read)
    values (
        old.user_id,
        'system',
        'Your membership at ' || coalesce(nullif(gym_name, ''), 'this gym') || ' has ended.',
        jsonb_build_object('gymId', old.gym_id, 'type', 'gym_membership_removed'),
        false
    );
    return old;
end;
$$;

revoke execute on function public.notify_gym_member_removal() from public, anon, authenticated;

drop trigger if exists trg_notify_gym_member_removal on public.gym_members;
create trigger trg_notify_gym_member_removal
after delete on public.gym_members
for each row execute function public.notify_gym_member_removal();
