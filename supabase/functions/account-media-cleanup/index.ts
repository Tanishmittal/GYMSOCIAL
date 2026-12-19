import { cleanBatch } from './batch.mjs';

// The scheduled job sends a short-lived one-time ticket. No caller supplies file paths.
Deno.serve(async request => {
    const ticket = request.headers.get('x-cleanup-ticket');
    if (request.method !== 'POST' || !ticket || !/^[0-9a-f-]{36}$/.test(ticket)) {
        return new Response('Forbidden', { status: 403 });
    }
    const url = Deno.env.get('SUPABASE_URL')!;
    const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const auth = await fetch(url + '/rest/v1/rpc/consume_account_cleanup_ticket', {
        method: 'POST',
        redirect: 'error',
        headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticket }),
    });
    if (!auth.ok || await auth.json() !== true) return new Response('Forbidden', { status: 403 });
    try {
        const removed = await cleanBatch(url, key);
        return Response.json({ removed });
    } catch {
        return new Response('Storage cleanup failed', { status: 500 });
    }
});
