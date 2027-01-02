// Test the actual migrations in an isolated PostgreSQL engine. Only the platform schemas are fixtures.
import { PGlite } from "../../.tools/checkdb/node_modules/@electric-sql/pglite/dist/index.js"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
const db = new PGlite()
try {
  await db.exec(`create role anon;create role authenticated;
create schema auth;create schema storage;
create table auth.users(id uuid primary key,raw_user_meta_data jsonb,created_at timestamptz default now());
create table auth.sessions(id uuid primary key,user_id uuid references auth.users on delete cascade,created_at timestamptz default now());
create function auth.uid() returns uuid language sql as $$select current_setting('app.uid')::uuid$$;
create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('session_id',current_setting('app.sid'))$$;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(bucket_id text,name text);
alter table storage.objects enable row level security;
grant usage on schema auth,storage to authenticated;
grant all on storage.objects to authenticated;`)
  for (const f of [
    ...(process.argv.includes("--fresh") ? [] : ["001_init.sql"]),
    "migrations/002_accounts.sql",
    "migrations/003_catalog.sql",
    "migrations/004_views.sql",
  ])
    await db.exec(readFileSync("supabase/" + f, "utf8"))
  const a = crypto.randomUUID(),
    b = crypto.randomUUID()
  await db.exec(
    `insert into auth.users(id) values('${a}'),('${b}');insert into auth.sessions(id,user_id) values('${a}','${a}'),('${b}','${b}');set role authenticated`,
  )
  const user = (id) => db.exec(`set app.uid='${id}';set app.sid='${id}'`)
  const q = async (s, p = []) => (await db.query(s, p)).rows
  await user(a)
  assert.deepEqual(await q("select user_id from profiles"), [{ user_id: a }])
  const answers = await (async () => {
    await db.exec("reset role")
    const r = await q(
      "select id,solutions[1] as answer,true as correct from bf_catalog where lesson='alphabet' and core",
    )
    await db.exec("set role authenticated")
    return r
  })()
  const p = {
    version: 1,
    name: "An",
    level: "A0",
    goal: 15,
    best: { fake: 100 },
    days: { "2026-01-01": { xp: 999999, work: {}, seconds: 0, reviews: 0 } },
    awards: ["fake"],
    attempts: answers,
    answers: { alphabet: answers },
    steps: { alphabet: 9 },
  }
  const id = crypto.randomUUID()
  const save = async (uid, version, event) =>
    (
      await q("select save_learning($1,$2,$3,$4::jsonb) as result", [
        uid,
        version,
        event,
        JSON.stringify(p),
      ])
    )[0].result
  p.memory = { bad: {} }
  await assert.rejects(() => save(a, 0, id), /invalid review/)
  delete p.memory
  assert.equal((await save(a, 0, id)).version, 1)
  assert.equal((await save(a, 0, id)).version, 1)
  assert.equal(
    (await q("select payload->'days' as days from user_progress"))[0].days["2026-01-01"]?.xp === 999999,
    false,
  )
  assert.equal((await q("select public.bf_match('L’été !',array['l''ete']) as ok"))[0].ok, true)
  assert.equal((await save(a, 0, crypto.randomUUID())).conflict, true)
  assert.equal((await q("select sum(points) as n from user_xp_history"))[0].n, 30)
  assert.deepEqual((await q("select payload->'best' as best from user_progress"))[0].best, {
    alphabet: 100,
  })
  await assert.rejects(() => q("update user_progress set version=55"))
  await assert.rejects(() => q("insert into user_xp_history values($1,'cheat',current_date,50)", [a]))
  const views = await q(
    "select viewname from pg_views where schemaname='public' and viewname like 'user_%'",
  )
  assert.equal(views.length, 20)
  for (const { viewname } of views) await q("select * from public." + viewname)
  await user(b)
  for (const { viewname } of views) assert.equal((await q("select * from public." + viewname)).length, 0)
  assert.equal((await q("select * from user_progress")).length, 0)
  await assert.rejects(() => save(a, 1, crypto.randomUUID()))
  await assert.rejects(() => q("select erase_learning($1,true,1)", [a]))
  await assert.rejects(() =>
    q("insert into storage.objects values('avatars',$1)", [a + "/" + "a".repeat(64)]),
  )
  await q("insert into storage.objects values('avatars',$1)", [b + "/" + "a".repeat(64)])
  await user(a)
  assert.equal((await q("select * from storage.objects")).length, 0)
  await q("select erase_learning($1,false,1)", [a])
  assert.equal((await q("select * from user_xp_history")).length, 0)
  assert.equal((await save(a, 1, crypto.randomUUID())).conflict, true)
  await q("select erase_learning($1,true,2)", [a])
  await db.exec("reset role")
  assert.equal((await q("select * from user_progress")).length, 0)
  console.log(
    "PostgreSQL OK: profiles, RLS, Storage paths, score, duplicate receipt, conflict, reset, delete",
  )
} catch (e) {
  console.error(e.message, e.detail, e.where, e.position, e.stack?.split("\n").slice(-3))
  process.exitCode = 1
} finally {
  await db.close()
}
