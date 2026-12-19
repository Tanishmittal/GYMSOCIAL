// Uses the same isolated PGlite installation as check-user-safety.cjs.
const { PGlite } = require('../.expo/safety-check/node_modules/@electric-sql/pglite');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');

async function check() {
    const { cleanBatch } = await import('./cleanup-account-media.mjs');
    const db = new PGlite();
    await db.exec(`
        create role anon;
        create role authenticated;
        create role service_role;
        create schema auth;
        create schema storage;
        create table auth.users(id uuid primary key);
        create table storage.objects(id uuid default gen_random_uuid(), bucket_id text, name text, owner_id text);
        insert into auth.users values ('11111111-1111-1111-1111-111111111111');
        insert into storage.objects(bucket_id, name, owner_id) values
           ('posts','feed/photo.jpg','11111111-1111-1111-1111-111111111111'),
           ('posts','feed/other.jpg','other'),
           ('posts','feed/reused.jpg','11111111-1111-1111-1111-111111111111'),
           ('chat-media','11111111-1111-1111-1111-111111111111/other/legacy-msg.jpg',null),
           ('chat-media','other/11111111-1111-1111-1111-111111111111/legacy-msg.jpg',null);
    `);
    await db.exec(readFileSync('supabase/migrations/20261219000001_account_media_cleanup.sql', 'utf8'));
    const batch = async () => (await db.query('select * from public.account_media_batch()')).rows;
    await db.exec('begin; delete from auth.users; rollback;');
    assert.deepEqual(await batch(), []);
    await db.exec("delete from auth.users; update storage.objects set id=gen_random_uuid(),owner_id='other' where name='feed/reused.jpg';");
    assert.equal((await batch()).length, 2);
    assert.equal((await db.query("select has_function_privilege('authenticated','public.account_media_batch()', 'EXECUTE') as allowed")).rows[0].allowed, false);
    let offline = true;
    const run = () => cleanBatch('https://example.supabase.co', 'mock', async (url, options) => {
        if (options.method === 'POST') return Response.json(await batch());
        assert.equal(options.method, 'DELETE');
        if (offline) return new Response(null, { status: 503 });
        const { prefixes } = JSON.parse(options.body);
        const removed = await db.query('delete from storage.objects where bucket_id=$1 and name=any($2::text[]) returning id',
            [url.split('/').pop(), prefixes]);
        return Response.json(removed.rows);
    });
    await assert.rejects(run, /Incomplete Storage cleanup/);
    offline = false;
    assert.equal(await run(), 2);
    assert.equal(await run(), 0);
    assert.equal((await db.query('select * from storage.objects')).rows.length, 3);
    await db.close();
    console.log('Account media rollback, permissions, ownership, path reuse and retry checks passed.');
}
check().catch(error => { console.error(error); process.exitCode = 1; });
