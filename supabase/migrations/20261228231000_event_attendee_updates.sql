begin;

create function public.notify_event_attendees() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
    v_event_id uuid;
    v_event_title text;
    notice text;
begin
    if tg_op = 'DELETE' then
        v_event_id := old.id;
        v_event_title := old.title;
        notice := 'Event cancelled: ' || v_event_title;
    else
        if row(new.title, new.starts_at, new.ends_at, new.location, new.map_url)
            is not distinct from row(old.title, old.starts_at, old.ends_at, old.location, old.map_url)
            or new.starts_at <= now() then
            return new;
        end if;
        v_event_id := new.id;
        v_event_title := new.title;
        notice := 'Event updated: ' || v_event_title;
    end if;

    insert into public.notifications(user_id, type, message, data, is_read)
        select a.user_id, 'system', notice,
            jsonb_build_object('type', 'event_update', 'eventId', v_event_id, 'cancelled', tg_op = 'DELETE'), false
        from public.event_attendees a where a.event_id = v_event_id;
    if tg_op = 'DELETE' then return old; end if;
    return new;
end $$;

create trigger event_attendee_change_notice
    after update of title, starts_at, ends_at, location, map_url on public.events
    for each row execute function public.notify_event_attendees();
-- Run before deletion so attendee rows still exist.
create trigger event_attendee_cancellation_notice
    before delete on public.events
    for each row when (old.starts_at > now())
    execute function public.notify_event_attendees();

commit;
