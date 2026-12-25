import {PGlite} from '@electric-sql/pglite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
const id='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',other='bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb'
try{
await db.exec(`
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
create table auth.users(id uuid primary key);
create table auth.identities(user_id uuid,provider text);
create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
create function auth.jwt() returns jsonb language sql as $$select current_setting('test.jwt')::jsonb$$;
insert into auth.users values ('${id}'),('${other}');
insert into auth.identities values ('${id}','google'),('${other}','google');`)
await db.exec(fs.readFileSync('supabase/001_intake.sql','utf8'))
const insert="insert into public.inquiries(email,details,consent_version) values('test@example.org','{}','v1')"
await db.exec(`insert into private.admin_users values ('${id}'); set role service_role;${insert}`)
await assert.rejects(db.exec(insert),{code:'23505'})
await db.exec('set role anon')
await assert.rejects(db.query('select * from inquiries'),{code:'42501'})
await db.exec(`set role authenticated;set test.uid='${other}';set test.jwt='{"amr":[{"method":"oauth"}]}'`)
const rows=async()=> (await db.query('select * from inquiries')).rows.length
assert.equal(await rows(),0)
await assert.rejects(db.exec(insert),{code:'42501'})
await db.exec(`set test.uid='${id}'; set test.jwt='{"amr":[{"method":"otp"}]}'`)
assert.equal(await rows(),0)
await db.exec(`set test.jwt='{"amr":[{"method":"oauth"}]}'`)
assert.equal(await rows(),1)
await db.exec("update inquiries set status='review'")
await db.exec("insert into recruitments(title,category,description,requirements,schedule,reward,recording,deadline,status) values('test','app','d','r','s','p','c',now()+interval '1 day','open')")
await db.exec('set role service_role')
const apply=`insert into applications(user_id,recruitment_id,email,details,adult,consent_version) select '${other}',id,'tester@example.org','{}',true,'v1' from recruitments`
await db.exec(apply)
await assert.rejects(db.exec(apply),{code:'23505'})
await db.exec("update recruitments set status='closed'")
await assert.rejects(db.exec(apply.replace(other,id)),{code:'P0001'})
await db.exec(`set role authenticated;update applications set status='selected';set test.uid='${other}'`)
assert.equal((await db.query('select * from applications')).rows.length,0)
await db.exec('reset role')
assert.equal((await db.query('select * from private.audit')).rows.length,4)
console.log('PostgreSQL access, status, audit, duplicates and closed recruitment checks passed')
}finally{await db.close()}
