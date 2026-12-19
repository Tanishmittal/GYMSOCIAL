create extension if not exists pg_net with schema extensions;

create table private.account_cleanup_tickets (
    token uuid primary key default gen_random_uuid(),
    expires_at timestamptz not null default now() + interval '2 minutes'
);
revoke all on private.account_cleanup_tickets from public, anon, authenticated;

create function public.consume_account_cleanup_ticket(ticket uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
    delete from private.account_cleanup_tickets where token = ticket and expires_at > now();
    return found;
end;
$$;
revoke all on function public.consume_account_cleanup_ticket(uuid) from public, anon, authenticated;
grant execute on function public.consume_account_cleanup_ticket(uuid) to service_role;

create function private.dispatch_account_cleanup()
returns bigint language plpgsql security definer set search_path = '' as $$
declare
    ticket uuid;
begin
    delete from private.account_cleanup_tickets where expires_at <= now();
    if not exists(select 1 from private.account_media_cleanup) then return null; end if;
    insert into private.account_cleanup_tickets default values returning token into ticket;
    return net.http_post(
        url := 'https://bvpzhfjzvdsqseuoaqlp.supabase.co/functions/v1/account-media-cleanup',
        headers := jsonb_build_object('Content-Type','application/json','x-cleanup-ticket',ticket::text),
        body := '{}'::jsonb, timeout_milliseconds := 45000
    );
end;
$$;
revoke all on function private.dispatch_account_cleanup() from public, anon, authenticated;
select cron.schedule('account-media-cleanup', '* * * * *', 'select private.dispatch_account_cleanup()');
