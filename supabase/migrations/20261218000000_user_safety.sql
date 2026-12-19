-- Deploy before the mobile update. Existing participant policies allow each
-- user to see either direction, but only the blocker can remove their row.
revoke all on public.user_blocks, public.reports from public, anon, authenticated;
grant select, delete, insert (blocker_id, blocked_id) on public.user_blocks to authenticated;
grant insert (reporter_id, target_type, target_id, reason) on public.reports to authenticated;
grant select on public.reports to service_role;

create policy "No self blocks" on public.user_blocks as restrictive for insert
with check (blocked_id <> blocker_id);
create policy "Valid profile reports" on public.reports as restrictive for insert
with check (target_type <> 'profile' or (
    target_id <> auth.uid() and length(trim(coalesce(reason, ''))) between 1 and 500
    and exists (select 1 from public.profiles p where p.id = target_id)
));

create function public.blocked_with(other_id uuid) returns boolean
language sql stable security invoker set search_path = '' as $$
    select exists (select 1 from public.user_blocks
        where (blocker_id = auth.uid() and blocked_id = other_id)
           or (blocked_id = auth.uid() and blocker_id = other_id))
$$;
revoke all on function public.blocked_with(uuid) from public;
grant execute on function public.blocked_with(uuid) to authenticated;

-- Remove both follows atomically. Unblocking does not restore either follow.
create function public.remove_blocked_follows() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
    delete from public.followers
    where (follower_id, following_id) in
        ((new.blocker_id, new.blocked_id), (new.blocked_id, new.blocker_id));
    return new;
end
$$;
revoke all on function public.remove_blocked_follows() from public, anon, authenticated;
create trigger remove_blocked_follows after insert on public.user_blocks
for each row execute function public.remove_blocked_follows();

-- Restrictive policies compose with existing ownership/participant checks.
create policy "Block direct messages" on public.messages as restrictive to authenticated
using (not public.blocked_with(case when sender_id = auth.uid() then receiver_id else sender_id end));
create policy "Block follows" on public.followers as restrictive to authenticated
using (not public.blocked_with(follower_id) and not public.blocked_with(following_id));
create policy "Hide blocked posts" on public.posts as restrictive for select to authenticated
using (not public.blocked_with(author_id));
create policy "Hide blocked stories" on public.stories as restrictive for select to authenticated
using (not public.blocked_with(user_id));
create policy "Hide blocked comments" on public.post_comments as restrictive for select to authenticated
using (not public.blocked_with(author_id));
create policy "Comment only on visible posts" on public.post_comments as restrictive to authenticated
using (true) with check (
    exists (select 1 from public.posts p where p.id = post_id)
);
create policy "Like only visible posts" on public.post_likes as restrictive for insert to authenticated
with check (exists (select 1 from public.posts p where p.id = post_id));

-- Private image paths begin with sender/recipient. Cover new uploads,
-- replacements and signed URL requests, even outside the message composer.
create policy "Respect blocks on private images" on storage.objects as restrictive to authenticated
using (bucket_id <> 'chat-media' or not exists (
    select 1 from public.user_blocks b
    where (b.blocker_id::text, b.blocked_id::text) in (
        (split_part(name, '/', 1), split_part(name, '/', 2)),
        (split_part(name, '/', 2), split_part(name, '/', 1))
    )
));
