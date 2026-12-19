// Run from the repo root after npm install --prefix .expo/safety-check @electric-sql/pglite@0.6.3
const { PGlite } = require('../.expo/safety-check/node_modules/@electric-sql/pglite');
const assert = require('node:assert/strict');
const migration = name => require('node:fs').readFileSync('supabase/migrations/' + name + '.sql', 'utf8');
const db = new PGlite();
const run = sql => db.exec(sql);
const value = async sql => (await db.query(sql)).rows[0].v;
const [owner, other, plan, shared] = [1,2,3,4].map(n => "'00000000-0000-4000-8000-00000000000" + n + "'");

async function check() {
    const base = migration('20261217000000_workout_save_and_event_capacity');
    const schema = migration('20260731000000_initial_schema');
    const fixes = migration('20260731000006_gymsocial_fixes');
    const hardening = migration('20260731000007_rls_hardening');
    await run(`
        create role anon; create role authenticated;
        create schema auth; create function auth.uid() returns uuid language sql as $$select nullif(current_setting('app.uid',true),'')::uuid$$;
        grant usage on schema auth to anon, authenticated;
        create table profiles(id uuid primary key); create table gyms(id uuid primary key); create table exercises(id uuid primary key);
        insert into profiles values (${owner}),(${other});
        ${schema.slice(schema.indexOf('create table if not exists public.routines'),schema.indexOf('-- 5. Messaging'))}
        ${fixes.split('-- 2. routine_exercises')[1].split('-- 3. progress_photos')[0]}
        alter table workout_sessions add column notes text, add column workout_type text, add column calories_burned float;
        alter table sets add column set_number int;
        grant all on all tables in schema public to authenticated;
        grant select on routines,routine_exercises to anon;
        ${hardening.split('-- 1. Messages')[0].split('-- 1. messages')[0].split('-- 2. Notifications')[0]}
        ${hardening.slice(hardening.indexOf('-- 7. routines'),hardening.indexOf('-- 13. Re-apply'))}
        ${base.slice(base.indexOf('alter table public.workout_sessions add column'))}
        ${migration('20261218000001_private_routine_exercises')}
    `);
    const workout = (key, weight) => run(`select save_workout(${owner}, '${key}', '{"minutes":15,"calories":120,"metricsDay":"2026-12-18","exercises":[{"name":"Press","sets":[{"weight":${weight},"reps":8},{"weight":${weight},"reps":9}]}]}')`);
    await run(`set role authenticated; set app.uid=${owner}`);
    await workout('baseline', 50);
    const records = () => value('select count(*)::int v from sets where is_pr');
    assert.equal(await records(), 2);
    await run('reset role');
    await run(migration('20261218000002_fitness_saves'));
    await run(migration('20261218000003_workout_stats'));
    await run('set role authenticated');
    assert.equal(await records(), 0);
    await workout('tie', 50);
    assert.equal(await records(), 0);
    await workout('best', 55);
    await workout('best', 55);
    assert.equal(await records(), 1);
    assert.equal(await value('select reps v from sets where is_pr'), 9);
    assert.equal(await value('select count(*)::int v from sets'), 6);
    assert.equal(await value('select calories_burned v from daily_metrics'), 360);
    await assert.rejects(workout('bad', -1));
    assert.equal(await value('select count(*)::int v from workout_sessions'), 3);
    const stats = () => value('select my_workout_stats() v');
    assert.deepEqual(await stats(), { workouts: 3, hours: 0.8, volume: 2635 });
    const create = id => run(`select save_private_plan(${id},'Push','{}','[{"exercise_name":"Bench"}]')`);
    await assert.rejects(run(`select save_private_plan(${plan},'Push','{}','[{"exercise_id":"00000000-0000-4000-8000-000000000002","exercise_name":"Bench"}]')`));
    assert.equal(await value('select count(*)::int v from routines'), 0);
    await create(plan); await create(plan); await create(shared);
    await run(`update routines set is_public=true where id=${shared}`);
    const visible = () => value('select count(*)::int v from routine_exercises');
    assert.equal(await visible(), 2);
    await run(`set app.uid=${other}`);
    assert.equal(await visible(), 1);
    assert.deepEqual(await stats(), { workouts: 0, hours: 0, volume: 0 });
    await assert.rejects(workout('forged', 80));
    await run("set app.uid=''; set role anon");
    assert.equal(await visible(), 1);
    await assert.rejects(stats());
    console.log('Fitness access, backfill, retries, PR ties, calories and rollback passed');
}
check().catch(error => { console.error(error.message, error.position, error.where); process.exitCode=1; }).finally(() => db.close());
