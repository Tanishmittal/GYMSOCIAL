begin;
create extension if not exists pg_net with schema extensions;
create schema if not exists private;
create table private.push_devices (
    token text primary key,
    user_id uuid not null references auth.users(id) on delete cascade,
    updated_at timestamptz not null default now()
);
revoke all on private.push_devices from public, anon, authenticated;

create function public.register_push_device(p_token text) returns void
language plpgsql security definer set search_path = '' as $$
begin
    if auth.uid() is null or p_token is null or
       p_token !~ '^(ExponentPushToken|ExpoPushToken)[[][A-Za-z0-9_-]+[]]$' then
        raise exception 'Invalid push registration';
    end if;
    insert into private.push_devices(token,user_id) values(p_token,auth.uid())
    on conflict(token) do update set user_id=excluded.user_id, updated_at=now();
end $$;
create function public.unregister_push_device(p_token text) returns void
language sql security definer set search_path = '' as $$
    delete from private.push_devices where token=p_token and user_id=auth.uid();
$$;
revoke all on function public.register_push_device(text), public.unregister_push_device(text) from public, anon;
grant execute on function public.register_push_device(text), public.unregister_push_device(text) to authenticated;

-- Keep lock-screen content generic. Network failures must not prevent a social action.
create function private.deliver_push(recipient uuid, destination jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare device record;
begin
    for device in select token from private.push_devices where user_id=recipient loop
        perform net.http_post(
            url := 'https://exp.host/--/api/v2/push/send',
            headers := '{"Content-Type":"application/json"}'::jsonb,
            body := jsonb_build_object('to',device.token,'title','GymSocial',
                'body','You have a new update','sound','default','channelId','default','data',destination)
        );
    end loop;
exception when others then
    raise warning 'Push enqueue failed';
end $$;
revoke all on function private.deliver_push(uuid,jsonb) from public, anon, authenticated;

create function private.push_notification_row() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
    if new.type <> 'message' and coalesce(new.data->>'type','') not in
        ('gym_join_request','gym_join_approved','gym_join_declined','gym_membership_removed') then
        perform private.deliver_push(new.user_id, jsonb_build_object('screen','notifications'));
    end if;
    return new;
end $$;
create trigger push_on_notification after insert on public.notifications
for each row execute function private.push_notification_row();

create function private.push_chat_message() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
    if new.sender_id <> new.receiver_id then
        perform private.deliver_push(new.receiver_id, jsonb_build_object('screen','chat','id',new.sender_id));
    end if;
    return new;
end $$;
create trigger push_on_chat after insert on public.messages
for each row execute function private.push_chat_message();
commit;
