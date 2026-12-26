begin;
-- Keep private comment and chat text off the lock screen.
create or replace function private.deliver_push(recipient uuid, destination jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare device record;
begin
    for device in select token from private.push_devices where user_id=recipient loop
        perform net.http_post(
            url := 'https://exp.host/--/api/v2/push/send',
            headers := '{"Content-Type":"application/json"}'::jsonb,
            body := jsonb_build_object('to',device.token,'title','GymSocial',
                'body',coalesce(nullif(destination->>'body',''),'You have a new update'),
                'sound','default','channelId','default','data',destination - 'body')
        );
    end loop;
exception when others then
    raise warning 'Push enqueue failed';
end $$;

create or replace function private.push_notification_row() returns trigger
language plpgsql security definer set search_path = '' as $$
declare body text;
begin
    if new.type <> 'message' and coalesce(new.data->>'type','') not in
        ('gym_join_request','gym_join_approved','gym_join_declined','gym_membership_removed') then
        body := case new.data->>'type'
            when 'post_comment' then split_part(new.message,' commented:',1) || ' commented on your post.'
            when 'post_like' then new.message || '.'
            when 'user_follow' then new.message || '.'
            when 'gym_post' then 'A gym you follow posted an update.'
            when 'gym_event' then 'A gym you follow shared an event update.'
            else 'You have a new update'
        end;
        perform private.deliver_push(new.user_id, jsonb_build_object('screen','notifications','body',body));
    end if;
    return new;
end $$;

create or replace function private.push_chat_message() returns trigger
language plpgsql security definer set search_path = '' as $$
declare actor text;
begin
    if new.sender_id <> new.receiver_id then
        select coalesce(nullif(full_name,''),nullif(username,''),'Someone') into actor
        from public.profiles where id=new.sender_id;
        perform private.deliver_push(new.receiver_id, jsonb_build_object(
            'screen','chat','id',new.sender_id,'body',coalesce(actor,'Someone') || ' sent you a message.'));
    end if;
    return new;
end $$;
commit;
