// Run from the repo root after npm install --prefix .expo/safety-check @electric-sql/pglite@0.6.3
// Uses a disposable database. No Supabase credentials or network access required.
const { PGlite } = require('../.expo/safety-check/node_modules/@electric-sql/pglite');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const migration = name => readFileSync('supabase/migrations/' + name + '.sql', 'utf8');
const db = new PGlite();
const run = query => db.exec(query);
const deny = query => assert.rejects(run(query), error => error.code === '42501');
const count = async (table, expected) => {
    assert.equal((await db.query('select * from ' + table)).rows.length, expected, table);
};
const [a, b, c] = [1, 2, 3].map(n => "'00000000-0000-4000-8000-00000000000" + n + "'");
const login = id => run(`set role authenticated; set app.uid = ${id}`);
const follow = (x, y) => `insert into followers(follower_id,following_id) values(${x},${y})`;
const message = (x, y) => `insert into messages(sender_id,receiver_id,content) values(${x},${y},'hello')`;
const block = (x, y) => `insert into user_blocks(blocker_id,blocked_id) values(${x},${y})`;
const image = (x, y) => `insert into storage.objects values('chat-media',${x} || '/' || ${y} || '/pic.jpg')`;

async function check() {
    await run(`
        create role authenticated; create role anon; create role service_role;
        create schema auth; create table auth.users(id uuid primary key);
        create function auth.uid() returns uuid language sql as $$select current_setting('app.uid')::uuid$$;
        create schema storage; create table storage.objects(bucket_id text, name text);
        alter table storage.objects enable row level security;
        create policy baseline on storage.objects using (true);
        grant usage on schema auth, storage to authenticated;
        grant all on storage.objects to authenticated;
    `);
    // Omit extension setup, Supabase signup triggers and unrelated gym policies.
    const initial = migration('20260731000000_initial_schema');
    await run(initial.slice(initial.indexOf('create table if not exists public.profiles'), initial.indexOf('-- User goals, nutrition')));
    await run(migration('20260731000005_followers_rls'));
    await run(migration('20260731000007_rls_hardening').split('-- 5. trainers')[0]);
    await run(`grant all on all tables in schema public to authenticated;
        insert into auth.users values (${a}),(${b}),(${c});
        insert into profiles(id) select id from auth.users;`);
    await run(migration('20261218000000_user_safety'));

    await login(b);
    await run(follow(b, a));
    await run(message(b, a));
    await run(image(b, a));
    await run(`insert into posts(id,author_id) values(${b},${b})`);
    await login(a);
    await run(follow(a, b));
    await count('messages', 1);
    await count('posts', 1);
    await deny(block(a, a));
    await deny(block(b, a));
    await run(block(a, b));
    await deny(message(a, b));
    await deny(follow(a, b));
    await count('posts', 0);
    await count('messages', 0);
    await count('storage.objects', 0);
    await deny(`insert into post_comments(post_id,author_id,content) values(${b},${a},'hi')`);
    await run(`insert into reports(reporter_id,target_type,target_id,reason) values(${a},'profile',${b},'Spam')`);
    await login(b);
    await deny(message(b, a));
    await deny(image(b, a));
    await deny(follow(b, a));
    await deny('select * from reports');
    await run('delete from user_blocks');
    await count('user_blocks', 1);
    await login(c);
    await run(message(c, a));
    await count('posts', 1);
    await count('user_blocks', 0);
    await login(a);
    await run('delete from user_blocks');
    await count('followers', 0);
    await run(message(a, b));
    await count('posts', 1);
    await count('storage.objects', 1);
}

check().then(() => console.log('User safety checks passed')).catch(error => {
    console.error(error);
    process.exitCode = 1;
}).finally(() => db.close());
