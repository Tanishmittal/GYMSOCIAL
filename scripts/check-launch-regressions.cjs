// Run with the same isolated PGlite installation as scripts/check-user-safety.cjs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { PGlite } = require('../.expo/safety-check/node_modules/@electric-sql/pglite');

const db = new PGlite();
const sql = prefix => {
    const dir = 'supabase/migrations/';
    const files = fs.readdirSync(dir).filter(name => name.startsWith(prefix));
    assert.equal(files.length, 1);
    return fs.readFileSync(dir + files[0], 'utf8');
};
const execute = text => db.exec(text);
const scalar = async text => (await db.query(text, [], { rowMode: 'array' })).rows[0][0];
const owner = '00000000-0000-4000-8000-000000000001';
const member = '00000000-0000-4000-8000-000000000002';
const login = id => execute("set role authenticated; set test.uid = '" + id + "'");
const accept = () => execute('insert into community_acceptances(user_id,version) values(auth.uid(),1) on conflict(user_id,version) do nothing');
const denied = query => assert.rejects(execute(query), error => error.code === '42501');

async function check() {
    await execute(`
        create role anon; create role authenticated;
        create schema auth; create schema storage;
        create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
        create table auth.users(id uuid primary key);
        insert into auth.users values ('${owner}'), ('${member}');
        grant usage on schema auth,storage to authenticated;
        create table storage.objects(bucket_id text);
    `);
    const initial = sql('20260731000000');
    for (const table of ['profiles','gyms','gym_plans','gym_amenities','gym_members']) {
        const start = initial.indexOf('create table if not exists public.' + table + ' (');
        assert.notEqual(start, -1);
        await execute(initial.slice(start, initial.indexOf(';', start) + 1));
    }
    for (const prefix of ['20260731000001','20260731000002','20260731000008']) await execute(sql(prefix));
    await execute(`
        alter table gyms add column membership_timezone text;
        alter table gym_members drop constraint gym_members_status_check;
        create table posts(id int); create table post_comments(id int); create table stories(id int);
        create table messages(id int); create table gym_reviews(id int);
        grant all on all tables in schema public, storage to authenticated;
        alter table profiles enable row level security;
        create policy read_profile on profiles for select using(true);
        create policy edit_profile on profiles for update using(id=auth.uid());
    `);
    for (const table of ['posts','post_comments','stories','messages','gym_reviews','gyms','storage.objects']) {
        await execute('alter table '+table+' enable row level security; create policy baseline on '+table+' for all using(true)');
    }
    // Exercise the existing billing and payment triggers against a minimal subscription schema.
    const extension = sql('20261204000000');
    await execute(extension.slice(0, extension.indexOf('-- 2.')));
    const details = sql('20261204000001');
    await execute(details.slice(0, details.indexOf('CREATE INDEX')));
    await execute(`
        alter table gym_membership_details add column billed_amount numeric;
        create table gym_membership_payments(id uuid primary key default gen_random_uuid(),membership_id uuid,
            gym_id uuid,user_id uuid,amount numeric,currency text,payment_method text,recorded_by uuid,
            request_key text,unique(membership_id,request_key));
        create table gym_membership_payment_notes(payment_id uuid,notes text);
    `);
    const billing = sql('20261204000002');
    await execute(billing.slice(billing.indexOf('CREATE FUNCTION public.gym_membership_plan_duration'),billing.indexOf('DROP FUNCTION public.record')));
    await execute(billing.slice(billing.indexOf('CREATE FUNCTION public.record_gym_membership_payment'), billing.indexOf('CREATE FUNCTION public.renew_')));
    const terms = sql('20261206000001');
    await execute(terms.slice(terms.indexOf('CREATE TABLE public.gym_membership_terms'), terms.indexOf('DROP POLICY IF EXISTS "Anyone can view active members')));
    await execute(terms.slice(terms.indexOf('CREATE FUNCTION public.record_gym_term_payment'), terms.indexOf('CREATE FUNCTION public.enroll_gym_member')));
    for (const prefix of ['20261221000001','20261221000002','20261221000003','20261221000004']) await execute(sql(prefix));

    await login(owner);
    const publish = plans => "select publish_gym('{\"name\":\"Gym\",\"membership_timezone\":\"Asia/Kolkata\"}',array['Shower'],'"+JSON.stringify(plans)+"')";
    await denied(publish([]));
    await denied("insert into storage.objects values ('posts')");
    await denied("insert into posts values (1)");
    await denied("insert into community_acceptances(user_id,version) values ('"+member+"',1)");
    await accept();
    await accept();
    await execute("insert into storage.objects values ('posts'); insert into posts values (1)");
    const setup = (id,name) => "select finish_profile('"+JSON.stringify({id,username:name,full_name:name,dob:'1990-04-12'})+"')";
    await execute(setup(owner,'owner'));
    await execute('update profiles set weight=75 where id=auth.uid() returning id');
    assert.equal((await scalar('select my_fitness_profile()')).weight,75);
    await login(member);
    await denied("insert into messages values (1)");
    assert.equal(await scalar('select count(*)::int from community_acceptances'),0);
    await assert.rejects(execute(setup(member,'member')), /community rules/);
    await accept();
    await execute(setup(member,'member'));
    await assert.rejects(execute(setup(owner,'wrong')),/Sign in again/);
    for (const col of ['dob','age','height','weight','gender','fitness_goal','activity_level','equipment_access','*']) {
        await denied('select '+col+' from profiles');
    }
    assert.equal(await scalar("select username from profiles where id='"+owner+"'"),'owner');
    assert.equal((await scalar('select my_fitness_profile()')).id,member);
    console.log('PASS Agreement isolation, media, profile privacy and own fitness updates');

    await login(owner);
    const usd = {name:'Monthly',price:100,features:{currency:'$',period:'month'}};
    await assert.rejects(execute(publish([usd, {...usd,price:-1}])),/non-negative/);
    for (const table of ['gyms','gym_plans','gym_amenities']) assert.equal(await scalar('select count(*)::int from '+table),0);
    await execute(publish([usd,{...usd,name:'New',price:1000,features:{currency:'₹',period:'month'}}]));
    assert.equal(await scalar('select count(*)::int from gym_plans'),2);
    assert.equal(await scalar('select count(*)::int from gym_amenities'),1);
    console.log('PASS Atomic gym publish rolls back gym, amenity and first plan');

    const request = name => execute(`insert into gym_members(gym_id,user_id,status,plan_id,plan_price,plan_currency,plan_period)
        select gym_id,auth.uid(),'pending',id,price,features::jsonb->>'currency',features::jsonb->>'period'
        from gym_plans where name='${name}'
        on conflict(gym_id,user_id) do update set status='pending',plan_id=excluded.plan_id,
            plan_price=excluded.plan_price,plan_currency=excluded.plan_currency,plan_period=excluded.plan_period`);
    await login(member);
    await assert.rejects(execute(`insert into gym_members(gym_id,user_id,plan_id,plan_price)
        select gym_id,auth.uid(),id,50 from gym_plans where name='Monthly'`), /plan changed/);
    await request('Monthly');
    await login(owner);
    await execute(`update gym_plans set price=200,features='{"currency":"€","period":"year"}' where name='Monthly';
        update gym_members set status='active'`);
    assert.equal(await scalar("select plan_price=100 and plan_currency='$' and plan_period='month' and end_date=start_date+interval '1 month' from gym_members"),true);
    await execute("select record_gym_membership_payment(id,25,'cash',null,'first') from gym_members");
    await login(member);
    await execute("update gym_members set status='cancelled'");
    await assert.rejects(request('New'), /payment history/);
    assert.equal(await scalar("select status='cancelled' and plan_currency='$' from gym_members"),true);
    await execute('reset role');
    assert.equal(await scalar('select billed_amount-amount_paid=75 from gym_membership_details'),true);
    assert.equal(await scalar("select amount=25 and currency='$' from gym_membership_payments"),true);
    console.log('PASS Approval honors original offer and cross-currency reapplication preserves $75 due');

    await login(owner);
    await execute(`update gym_plans set features='{"currency":"$","period":"month"}' where name='Monthly'`);
    await login(member);
    await request('Monthly');
    await login(owner);
    await execute("update gym_members set status='active'");
    await execute('reset role');
    assert.equal(await scalar('select billed_amount=300 and amount_paid=25 from gym_membership_details'),true);
    assert.equal(await scalar('select count(*)::int from gym_membership_payments'),1);
    console.log('PASS Rejoining in the original currency carries the balance forward exactly once');

    // Reproduce the old stale-screen overpayment, then roll back and apply the fix.
    await execute("begin; select record_gym_membership_payment(id,300,'cash',null,'over') from gym_members");
    assert.equal(await scalar('select amount_paid>billed_amount from gym_membership_details'),true);
    await execute('rollback');
    await execute(sql('20261221000005'));
    await execute(`insert into gym_membership_terms(membership_id,price,currency,period,start_date,end_date)
        select id,1000,'₹','month',now(),now()+interval '1 month' from gym_members`);
    const pay = (amount,due,key,term=false,currency=term?'₹':'$') =>
        execute(`select record_gym_payment(id,${term?'(select id from gym_membership_terms)':'null'},${amount},
            'cash','receipt','${key}',${due},'${currency}') from gym_members`);
    await login(member);
    await assert.rejects(pay(25,275,'member'),/Membership unavailable/);
    await login(owner);
    await denied("select record_gym_membership_payment(id,25,'cash',null,'old') from gym_members");
    await denied("select record_gym_term_payment(id,25,'cash',null,'old') from gym_membership_terms");
    await assert.rejects(pay(276,275,'over'), /exceeds/);
    await assert.rejects(pay(25,275,'wrong',false,'₹'), /balance changed/);
    await pay(25,275,'again');
    await pay(25,275,'again');
    await assert.rejects(pay(26,275,'again'), /different payment/);
    await assert.rejects(pay(25,275,'stale'), /balance changed/);
    await pay(250,250,'finish');
    await pay(250,250,'finish');
    await pay(250,1000,'term',true);
    await pay(250,1000,'term',true);
    await assert.rejects(pay(250,1000,'other',true), /balance changed/);
    await assert.rejects(pay(751,750,'too-much',true), /exceeds/);
    await execute('reset role');
    assert.equal(await scalar('select amount_paid=billed_amount from gym_membership_details'),true);
    assert.equal(await scalar('select amount_paid=250 from gym_membership_terms'),true);
    assert.equal(await scalar('select count(*)::int from gym_membership_payments'),4);
    console.log('PASS Duplicate, stale, unauthorized and excess payments for original and renewal balances');
}

check().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(() => db.close());
