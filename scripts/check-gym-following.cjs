// Same isolated PGlite install as scripts/check-launch-regressions.cjs. No network.
const { PGlite } = require('../.expo/safety-check/node_modules/@electric-sql/pglite');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const db = new PGlite();
const run = sql => db.exec(sql);
const id = i => "'00000000-0000-4000-8000-00000000000" + i + "'";
const login = i => run('set role authenticated; set test.uid = ' + id(i));
const scalar = async sql => (await db.query(sql, [], { rowMode: 'array' })).rows[0][0];
const denied = sql => assert.rejects(run(sql), e => e.code === '42501');

async function check() {
    await run(`
        create role authenticated; create role anon; create schema auth;
        grant usage on schema auth to authenticated;
        create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
        create function accepted_community_rules() returns boolean language sql as $$select true$$;
        create table gyms(id uuid primary key,owner_id uuid,name text);
        create table gym_followers(gym_id uuid,user_id uuid,primary key(gym_id,user_id));
        create table posts(id uuid primary key default gen_random_uuid(),author_id uuid,gym_id uuid);
        create table events(id uuid primary key default gen_random_uuid(),gym_id uuid,title text,location text,starts_at timestamptz,ends_at timestamptz);
        create table notifications(user_id uuid,type text,message text,data jsonb,is_read boolean);
        create table muted_users(user_id uuid,muted_user_id uuid);
        create table user_blocks(blocker_id uuid,blocked_id uuid);
        grant select on gyms to authenticated;
        grant insert,select,update on posts,events to authenticated;
        alter table posts enable row level security;
        alter table events enable row level security;
        create policy existing_post_policy on posts for all using (true);
        create policy existing_event_policy on events for all using (true);
        insert into gyms values (${id(8)},${id(1)},'Downtown'),(${id(9)},${id(7)},'East');
        insert into gym_followers select ${id(8)},uid from (values (${id(1)}::uuid),(${id(2)}),(${id(3)}),(${id(4)}),(${id(5)})) as follows(uid);
        insert into gym_followers values (${id(9)},${id(6)});
        insert into muted_users values (${id(3)},${id(1)});
        insert into user_blocks values (${id(4)},${id(1)}),(${id(1)},${id(5)});
    `);
    await run(fs.readFileSync('supabase/migrations/20261221000006_gym_follower_updates.sql','utf8'));
    await run(`
        create table auth.users(id uuid primary key);
        insert into auth.users values (${id(1)}),(${id(2)});
        create table challenges(id uuid primary key default gen_random_uuid(),title text,description text,total_days int,start_date date,end_date date);
        grant select on challenges to authenticated;
    `);
    await run(fs.readFileSync('supabase/migrations/20261221000007_arena_creation.sql','utf8'));
    const publish = gym => `select publish_arena_challenge('Run','Daily',7,${gym})`;
    await login(2);
    await run(publish('null'));
    assert.equal(await scalar('select end_date-start_date from challenges where creator_id=auth.uid()'),6);
    await denied(publish(id(8)));
    await denied("insert into challenges(title) values('Spoof')");
    await denied("insert into events(title) values('No gym')");
    await assert.rejects(run("select publish_arena_challenge('Run','Daily',0,null)"), /duration/);
    await login(1);
    await run(publish(id(8)));
    assert.equal(await scalar('select gym_name from challenges where creator_id=auth.uid()'),'Downtown');
    await denied(publish(id(9)));
    console.log('PASS Arena challenge creation, duration, attribution and gym permissions');
    const post = `insert into posts(author_id,gym_id) values(auth.uid(),${id(8)})`;
    const event = `insert into events(gym_id,title,starts_at) values(${id(8)},'Meet',now()+interval '1 day')`;
    await login(2);
    await denied(post);
    await denied(event);
    await login(1);
    await run('insert into posts(author_id) values(auth.uid())');
    await run(post);
    await run(event);
    await run("update events set title=title; update events set location='Studio B'");
    await run("reset role");
    assert.equal(await scalar('select count(*)::int from notifications'),3);
    assert.equal(await scalar(`select bool_and(user_id=${id(2)} and not is_read and data->>'gymId'=${id(8)}) from notifications`),true);
    assert.equal(await scalar("select count(*)::int from notifications n join posts p on p.id::text=n.data->>'postId' where data->>'type'='gym_post'"),1);
    assert.equal(await scalar("select count(*)::int from notifications n join events e on e.id::text=n.data->>'eventId' where data->>'type'='gym_event'"),2);
    await run('delete from gym_followers where user_id='+id(2));
    await login(1);
    await run(post);
    await run('reset role');
    assert.equal(await scalar('select count(*)::int from notifications'),3);
    console.log('PASS Owner-only updates, post and event destinations, mute/block exclusions, no-op edits and unfollow');
}

check().catch(e => { console.error(e.message); process.exitCode = 1; }).finally(() => db.close());
