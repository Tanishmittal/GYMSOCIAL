const { PGlite } = require('../.expo/safety-check/node_modules/@electric-sql/pglite');
const assert = require('node:assert/strict');
const fs = require('node:fs');
// Production FK snapshot, with simplified UUID primary keys and no user data.
const keys = require('./account-deletion-fks.json');
const migration = suffix => fs.readFileSync('supabase/migrations/2026121900000' + suffix + '.sql','utf8');
const db = new PGlite();
const execute = sql => db.exec(sql);
const scalar = async sql => Object.values((await db.query(sql)).rows[0])[0];
const id = n => "'00000000-0000-4000-8000-" + String(n).padStart(12,'0') + "'";
async function main() {
    await execute(`
        create role anon; create role authenticated; create role service_role;
        create schema auth; create schema storage; create schema cron;
        create table cron.job(jobid bigint, command text, active boolean);
        insert into cron.job values(1,'select public.purge_expired_deleted_accounts();',true),(2,'select 1',true);
        create function cron.unschedule(bigint) returns void language sql as 'delete from cron.job where jobid=$1';
        create function auth.uid() returns uuid language sql as $$select current_setting('test.viewer',true)::uuid$$;
        create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text,owner_id text);
    `);
    const table = name => name === 'users' ? 'auth.users' : 'public.'+name;
    const tables = new Set(keys.flatMap(([child,,parent]) => [child,parent]));
    for(const t of tables) await execute('create table '+table(t)+'(id uuid primary key default gen_random_uuid())');
    for(const [child,field,parent,action,required] of keys){
        const behavior = {a:'no action',c:'cascade',n:'set null',r:'restrict'}[action];
        if(field !== 'id') await execute('alter table '+table(child)+' add column '+field+' uuid '+(required?'not null':''));
        await execute('alter table '+table(child)+' add foreign key ('+field+') references '+table(parent)+'(id) on delete '+behavior);
    }
    await execute(`
        alter table profiles add deleted_at timestamptz;
        alter table notifications add data jsonb;
        insert into auth.users values(${id(1)}),(${id(2)});
        insert into profiles values(${id(1)},now()),(${id(2)},null);
        insert into storage.objects(bucket_id,name,owner_id) values('posts','a',${id(1)}),('posts','b',${id(2)});
        insert into gyms(id,owner_id) values(${id(3)},${id(1)});
        insert into gym_plans(id,gym_id) values(${id(4)},${id(3)});
        insert into gym_members(gym_id,user_id,plan_id) values(${id(3)},${id(2)},${id(4)});
        insert into posts(author_id,gym_id) values(${id(2)},${id(3)}),(${id(1)},null);
        insert into workout_sessions(id,user_id,gym_id) values(${id(5)},${id(1)},null),(${id(6)},${id(2)},${id(3)});
        insert into exercise_gif(id) values(${id(7)});
        insert into exercise_logs(id,session_id,exercise_id) values(${id(8)},${id(5)},${id(7)});
        insert into sets(log_id) values(${id(8)});
        insert into messages(sender_id,receiver_id) values(${id(2)},${id(1)}),(${id(1)},${id(2)});
    `);
    await execute(migration('1_account_media_cleanup'));
    const sql = migration('2_instant_account_deletion');
    await assert.rejects(execute('delete from auth.users where id='+id(1)),/foreign key/);
    await assert.rejects(execute(sql),/Resolve existing scheduled/);
    await execute('update profiles set deleted_at=null');
    await execute(sql);
    assert.equal(await scalar('select jobid from cron.job'),2);
    assert.equal(await scalar("select has_function_privilege('anon','public.delete_my_account_now()', 'execute')"),false);
    await assert.rejects(execute('select delete_my_account_now()'),/Sign in required/);
    await execute(`set test.viewer=${id(1)}; set role authenticated;`);
    await execute('begin; select delete_my_account_now(); rollback; reset role;');
    assert.equal(await scalar('select count(*)::int from messages'),2);
    assert.equal(await scalar('select count(*)::int from private.account_media_cleanup'),0);
    await execute('set role authenticated; select delete_my_account_now(); reset role;');
    for(const t of ['gyms','gym_members','gym_plans','messages','exercise_logs','sets']){
        assert.equal(await scalar('select count(*)::int from '+t),0,t);
    }
    for(const t of ['profiles','auth.users','posts','workout_sessions','private.account_media_cleanup']){
        assert.equal(await scalar('select count(*)::int from '+t),1,t);
    }
    assert.equal(await scalar('select id='+id(2)+' from auth.users'),true);
    assert.equal(await scalar('select path from private.account_media_cleanup'),'a');
    await db.close();
    console.log('Deletion, rollback, access, member preservation, media queue and schedule checks passed');
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
