-- Record only committed account removals. Never remove files during the grace period.
-- Storage objects must be removed through the Storage API, not by deleting metadata.
create schema if not exists private;
create table private.account_media_cleanup (
    object_id uuid primary key,
    bucket text not null,
    path text not null,
    queued_at timestamptz not null default now()
);
revoke all on private.account_media_cleanup from public, anon, authenticated;

create function private.queue_account_media()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
    insert into private.account_media_cleanup(object_id, bucket, path)
    select id, bucket_id, name from storage.objects
    where owner_id = old.id::text
       or (bucket_id = 'chat-media' and coalesce(owner_id, '') = ''
           and split_part(name, '/', 1) = old.id::text
           and split_part(name, '/', 3) like 'legacy-%')
    on conflict do nothing;
    return old;
end;
$$;
revoke all on function private.queue_account_media() from public, anon, authenticated;
create trigger queue_account_media before delete on auth.users
for each row execute function private.queue_account_media();

-- Retire missing objects on the next pass, including completed API removals.
-- Compare the immutable object ID as well as the path so re-used names are skipped.
create function public.account_media_batch()
returns table(bucket text, path text)
language plpgsql security definer set search_path = '' as $$
begin
    delete from private.account_media_cleanup q
    where not exists (
        select 1 from storage.objects o where o.id = q.object_id
        and o.bucket_id = q.bucket and o.name = q.path
    );
    return query
    with batch as (
        select object_id from private.account_media_cleanup
        order by queued_at, object_id limit 100 for update skip locked
    )
    update private.account_media_cleanup q set queued_at = clock_timestamp()
    from batch where q.object_id = batch.object_id returning q.bucket, q.path;
end;
$$;
revoke all on function public.account_media_batch() from public, anon, authenticated;
grant execute on function public.account_media_batch() to service_role;
