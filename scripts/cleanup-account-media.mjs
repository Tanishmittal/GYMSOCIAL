import { pathToFileURL } from 'node:url';

export async function cleanBatch(url, key, request = fetch) {
    if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) || !key) throw Error('Missing or invalid cleanup configuration');
    const headers = { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' };
    const response = await request(url + '/rest/v1/rpc/account_media_batch', {
        method: 'POST', headers, body: '{}', redirect: 'error',
    });
    if (!response.ok) throw Error('Cleanup queue unavailable: ' + response.status);
    const groups = new Map();
    const rows = await response.json();
    for (const { bucket, path } of rows) {
        if (!bucket || !path || path.split('/').some(part => !part || part === '..' || part === '.')) {
            throw Error('Invalid queue entry');
        }
        if (!groups.has(bucket)) groups.set(bucket, []);
        groups.get(bucket).push(path);
    }
    let failed = false;
    for (const [bucket, prefixes] of groups) {
        const result = await request(url + '/storage/v1/object/' + encodeURIComponent(bucket), {
            method: 'DELETE', headers, body: JSON.stringify({ prefixes }), redirect: 'error',
        });
        if (!result.ok || (await result.json()).length !== prefixes.length) failed = true;
    }
    if (failed) throw Error('Incomplete Storage cleanup. Remaining objects will be retried.');
    return rows.length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const total = await cleanBatch(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
    console.log('Storage objects removed:', total);
}
