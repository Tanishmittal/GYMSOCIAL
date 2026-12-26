begin;
-- A reply notifies its parent author. Preserve the post owner's comment alert.
create or replace function public.handle_post_comment_notification()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
    owner_id uuid;
    parent_author uuid;
    image text;
    actor text;
    snippet text;
begin
    select author_id, image_url into owner_id, image from public.posts where id=new.post_id;
    select coalesce(nullif(full_name,''),nullif(username,''),'Someone') into actor
        from public.profiles where id=new.author_id;
    actor := coalesce(actor,'Someone');
    if new.parent_id is not null then
        select author_id into parent_author from public.post_comments
        where id=new.parent_id and post_id=new.post_id;
    end if;
    if parent_author is not null and parent_author <> new.author_id then
        insert into public.notifications(user_id,type,message,data,is_read)
        values(parent_author,'comment',actor || ' replied to your comment',
            jsonb_build_object('postId',new.post_id,'commentId',new.id,'type','comment_reply','postImage',image),false);
    end if;
    if owner_id is not null and owner_id <> new.author_id and owner_id is distinct from parent_author then
        snippet := left(new.content,35) || case when length(new.content)>35 then '...' else '' end;
        insert into public.notifications(user_id,type,message,data,is_read)
        values(owner_id,'comment',actor || ' commented: "' || snippet || '"',
            jsonb_build_object('postId',new.post_id,'commentId',new.id,'type','post_comment','postImage',image),false);
    end if;
    return new;
end $$;
create or replace function private.push_notification_row() returns trigger
language plpgsql security definer set search_path = '' as $$
declare body text;
begin
    if new.type <> 'message' and coalesce(new.data->>'type','') not in
        ('gym_join_request','gym_join_approved','gym_join_declined','gym_membership_removed') then
        body := case new.data->>'type'
            when 'comment_reply' then new.message || '.'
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

commit;
