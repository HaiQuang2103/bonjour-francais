-- Run once, as the owner, before 003_catalog. No service key in the app.
begin;
create table public.profiles(
 user_id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default '' check(length(display_name)<=100),
 full_name text not null default '' check(length(full_name)<=100),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create table public.user_progress(
 user_id uuid primary key references auth.users(id) on delete cascade,
 version bigint not null check(version>0),generation bigint not null default 0,
 payload jsonb not null check(jsonb_typeof(payload)='object'),
 avatar_path text,created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create table public.user_sync_events(
 user_id uuid references auth.users(id) on delete cascade,
 event_id uuid not null,version bigint not null,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 primary key(user_id,event_id),unique(user_id,version)
);
create table public.user_xp_history(
 user_id uuid references auth.users(id) on delete cascade,
 reward text not null, day_key date not null,points int not null check(points in (10,20,30,50)),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 primary key(user_id,reward)
);
create index xp_day on public.user_xp_history(user_id,day_key);
create table public.bf_catalog(id text primary key,lesson text not null,level text not null,chapter int not null,core boolean not null,skill text not null,solutions text[] not null);
alter table public.bf_catalog enable row level security;
revoke all on public.bf_catalog from public,anon,authenticated;
create function public.bf_create_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(user_id,display_name,full_name,created_at) values(new.id,
 left(coalesce(new.raw_user_meta_data->>'display_name',new.raw_user_meta_data->>'full_name',''),40),
 left(coalesce(new.raw_user_meta_data->>'full_name',''),100),coalesce(new.created_at,now())) on conflict do nothing;
 return new;
end $$;
revoke all on function public.bf_create_profile() from public,anon,authenticated;
create trigger bf_profile after insert on auth.users for each row execute function public.bf_create_profile();
insert into public.profiles(user_id,created_at) select id,coalesce(created_at,now()) from auth.users on conflict do nothing;

-- Check the session row so global logout also blocks an unexpired JWT.
create function public.bf_active() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from auth.sessions where user_id=auth.uid() and id=(auth.jwt()->>'session_id')::uuid)
$$;
create function public.recent_login() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from auth.sessions where user_id=auth.uid() and id=(auth.jwt()->>'session_id')::uuid and created_at>now()-interval '5 minutes')
$$;
revoke all on function public.bf_active(),public.recent_login() from public,anon;
grant execute on function public.bf_active(),public.recent_login() to authenticated;
do $$ declare t text;begin
 foreach t in array array['profiles','user_progress','user_sync_events','user_xp_history'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('create policy own_read on public.%I for select to authenticated using (user_id=(select auth.uid()) and (select public.bf_active()))',t);
 end loop;
 if to_regclass('public.learner_snapshots') is not null then
 revoke all on public.learner_snapshots from public,anon,authenticated;
 grant select on public.learner_snapshots to authenticated;
 create policy require_live on public.learner_snapshots as restrictive for select to authenticated using ((select public.bf_active()));
 end if;
end $$;

-- Incremental, server-derived rewards. A snapshot is never allowed to assign points or a badge directly.
create function public.bf_norm(a text) returns text language sql immutable set search_path='' as $$
 select trim(regexp_replace(regexp_replace(translate(lower(normalize(a,NFC)), '’‘.!?…,:;«»"', '''''          '), '[[:space:]]+', ' ', 'g'), ' *'' *', '''', 'g'))
$$;
create function public.bf_match(a text,solutions text[]) returns boolean language sql immutable set search_path='' as $$
 select s=any(solutions) or replace(replace(replace(regexp_replace(normalize(s,NFD),U&'[\0300-\036F]','','g'),'œ','oe'),'æ','ae'),'đ','d')=any(solutions)
 from (select public.bf_norm(a) s) n
$$;
create function public.save_learning(p_user uuid,p_version bigint,p_event uuid,p_payload jsonb,p_avatar text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();old public.user_progress; v bigint; j jsonb:=p_payload; b jsonb; days jsonb:='{}'; pair record; x record; k text;d date; goal int; score int; validated jsonb; today date; zone text;
begin
 if u is null or p_user is distinct from u or not public.bf_active() then raise exception 'forbidden' using errcode='42501';end if;
 perform 1 from public.profiles where user_id=u for update;
 select * into old from public.user_progress where user_id=u;
 v:=coalesce(old.version,0);
 if exists(select 1 from public.user_sync_events where user_id=u and event_id=p_event) then return jsonb_build_object('user_id',u,'version',v);end if;
 if p_version is distinct from v then return '{"conflict":true}'::jsonb;end if;
 if p_event is null or j is null or jsonb_typeof(j)<>'object' or octet_length(j::text)>12582912 or (j->>'version') is distinct from '1'
 or coalesce(j->>'level','') not in ('A0','A1','A2','B1') or length(coalesce(j->>'name',''))>100
 or coalesce(jsonb_typeof(j->'days'),'null')<>'object' or coalesce(jsonb_typeof(j->'attempts'),'null')<>'array'
 or coalesce((j->>'goal')::int,0) not between 1 and 1440
 or (p_avatar is not null and (split_part(p_avatar,'/',1)<>u::text or split_part(p_avatar,'/',2)!~'^[a-f0-9]{64}$' or not exists(select 1 from storage.objects where bucket_id='avatars' and name=p_avatar)))
 then raise exception 'invalid payload';end if;
 zone:=coalesce(j->>'zone','Asia/Ho_Chi_Minh'); today:=(now() at time zone zone)::date;goal:=(j->>'goal')::int;
 if jsonb_typeof(coalesce(j->'memory','{}'))<>'object' or exists(
   select 1 from jsonb_each(j->'memory') m where trim(m.key)='' or
    coalesce(jsonb_typeof(m.value->'due'),'')<>'number' or (m.value->>'due')::numeric<=0 or
    coalesce(jsonb_typeof(m.value->'ease'),'')<>'number' or (m.value->>'ease')::numeric<1 or
    coalesce(jsonb_typeof(m.value->'run'),'')<>'number' or (m.value->>'run')::int<0 or
    coalesce(jsonb_typeof(m.value->'interval'),'')<>'number' or (m.value->>'interval')::numeric<0
 ) then raise exception 'invalid review'; end if;
 b:=coalesce(old.payload->'best','{}');
 for pair in select * from jsonb_each(j->'days') loop
 d:=pair.key::date;
 if to_char(d,'YYYY-MM-DD')<>pair.key or d>today+1 or d<'2000-01-01' or (pair.value->>'seconds')::int not between 0 and 172800 or (pair.value->>'reviews')::int not between 0 and 50000 or jsonb_typeof(pair.value->'work')<>'object' then raise exception 'invalid activity';end if;
 if not (pair.value ?& array['seconds','work','reviews']) or
    exists(select 1 from jsonb_each_text(pair.value->'work') where value::int not between 0 and 172800)
 then raise exception 'invalid activity';end if;
 if (pair.value->>'seconds')::int=0 and (pair.value->>'reviews')::int=0 and pair.value->'work'='{}'::jsonb
 and not exists(select 1 from jsonb_array_elements(j->'attempts') a where
 (to_timestamp((a->>'time')::double precision/1000) at time zone zone)::date=d) then continue;end if;
 days:=days||jsonb_build_object(pair.key,pair.value||'{"xp":0}'::jsonb);
 if (pair.value->>'seconds')::int>=goal*60 and (select sum(value::int) from jsonb_each_text(pair.value->'work')) >=goal*60 then
 insert into public.user_xp_history values(u,'daily'||pair.key,d,30) on conflict do nothing;end if;
 if (pair.value->>'reviews')::int>=10 and exists(select 1 from jsonb_each(j->'memory') where value?'due' and value?'ease') then
 insert into public.user_xp_history values(u,'cards'||pair.key,d,10) on conflict do nothing;end if;
 end loop;
 -- Validate full attempts from the lesson log and the last completed legacy run.
 for x in select t->>'id' as lesson,t->'responses' as answers from jsonb_array_elements(j->'completions') t
 union all select key,value from jsonb_each(j->'answers') where (j->'steps'->>key)::int=9 loop
 select case when count(distinct c.id)=5 and count(*)=5 then
  count(*) filter(where public.bf_match(a->>'answer',c.solutions) and (a->>'correct')::boolean)*20 end into score
 from jsonb_array_elements(x.answers) a join public.bf_catalog c on c.id=a->>'id' and c.lesson=x.lesson and c.core;
 if score is null then continue;end if;
 k:=x.lesson;
 b:=b||jsonb_build_object(k,greatest(score,coalesce((b->>k)::int,0)));
 d:=coalesce((j->'rewardDays'->>k)::date,today);
 if not days?d::text then d:=today;end if;
 if score>=80 then insert into public.user_xp_history values(u,k,d,20) on conflict do nothing;end if;
 if score=100 then insert into public.user_xp_history values(u,k||'-perfect',d,10) on conflict do nothing;end if;
 end loop;
 for x in select t->>'name' as title,t->'responses' as answers from jsonb_array_elements(j->'tests') t loop
 if x.title='Đầu vào' or x.title~'^(A0|A1|A2|B1) · (Chương [1-5]|Cuối cấp)$' then
 select count(distinct c.id) into score from jsonb_array_elements(x.answers) a join public.bf_catalog c on c.id=a->>'id'
 where length(trim(a->>'answer'))>0 and (x.title='Đầu vào' or (c.level=left(x.title,2) and (x.title like '%Cuối cấp' or c.chapter::text=right(x.title,1))));
 if score=(case when x.title='Đầu vào' then 12 when x.title like '%Cuối cấp' then 15 else 8 end) then
 k:='test'||x.title;d:=coalesce((j->'rewardDays'->>k)::date,today);
 insert into public.user_xp_history values(u,k,case when days?d::text then d else today end,50) on conflict do nothing;
 end if;end if;
 end loop;
 for x in select day_key,sum(points) as xp from public.user_xp_history where user_id=u group by day_key loop
 k:=to_char(x.day_key,'YYYY-MM-DD');
 days:=days||jsonb_build_object(k,coalesce(days->k,'{"seconds":0,"reviews":0,"work":{}}')||jsonb_build_object('xp',x.xp));
 end loop;
 select coalesce(jsonb_agg(a||jsonb_build_object('skill',c.skill,'correct',coalesce((a->>'correct')::boolean,false) and (coalesce(public.bf_match(a->>'answer',c.solutions),false) or (not c.core and a->>'self'='true')) is true) order by n),'[]') into validated
 from jsonb_array_elements(j->'attempts') with ordinality t(a,n) join public.bf_catalog c on c.id=a->>'id';
 j:=(j-'badges'-'xp'-'achievements')||jsonb_build_object('avatar','','best',b,'days',days,'attempts',validated,
 'awards',coalesce((select jsonb_agg(reward order by reward) from public.user_xp_history where user_id=u),'[]'),
 'rewardDays',coalesce((select jsonb_object_agg(reward,day_key) from public.user_xp_history where user_id=u),'{}'));
 update public.profiles set display_name=coalesce(j->>'name',''),full_name=coalesce(j->>'fullName',full_name),updated_at=now() where user_id=u;
 insert into public.user_progress(user_id,version,payload,avatar_path) values(u,v+1,j,p_avatar)
 on conflict(user_id) do update set version=v+1,payload=j,avatar_path=p_avatar,updated_at=now();
 insert into public.user_sync_events(user_id,event_id,version) values(u,p_event,v+1);
 return jsonb_build_object('user_id',u,'version',v+1);
end $$;
revoke all on function public.save_learning(uuid,bigint,uuid,jsonb,text) from public,anon;
grant execute on function public.save_learning(uuid,bigint,uuid,jsonb,text) to authenticated;

create function public.erase_learning(p_user uuid,p_delete boolean,p_version bigint) returns void language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();prior public.user_progress;
begin
 if u is null or p_user is distinct from u or not public.recent_login() then raise exception 'reauthenticate' using errcode='42501';end if;
 perform 1 from public.profiles where user_id=u for update;
 select * into prior from public.user_progress where user_id=u;
 if coalesce(prior.version,0) is distinct from p_version then raise exception 'version conflict';end if;
 if p_delete then
 delete from auth.users where id=u;
 else
 delete from public.user_xp_history where user_id=u;
 if to_regclass('public.learner_snapshots') is not null then
 delete from public.learner_snapshots where owner=u;
 end if;
 update public.user_progress set generation=generation+1,version=version+1,updated_at=now(),
 payload=(select jsonb_object_agg(key,value) from jsonb_each(prior.payload) where key in ('version','name','fullName','avatar','setup','level','goal','target','purpose','zone','language','dark','size','speed','voice','strict','translate','sound','remind'))
 where user_id=u;
 end if;
end $$;
revoke all on function public.erase_learning(uuid,boolean,bigint) from public,anon;
grant execute on function public.erase_learning(uuid,boolean,bigint) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('avatars','avatars',false,500000,array['image/jpeg','image/png','image/webp'])
on conflict(id) do nothing;
do $$begin
 if exists(select 1 from storage.buckets where id='avatars' and (public or file_size_limit is null or file_size_limit>500000 or allowed_mime_types is null or not allowed_mime_types <@ array['image/jpeg','image/png','image/webp'])) then raise exception 'Check existing avatars bucket settings';end if;
end$$;
create policy bf_avatar_owner on storage.objects for all to authenticated
 using(bucket_id='avatars' and (select public.bf_active()) and split_part(name,'/',1)=(select auth.uid())::text)
 with check(bucket_id='avatars' and (select public.bf_active()) and split_part(name,'/',1)=(select auth.uid())::text and name~'^[a-f0-9-]+/[a-f0-9]{64}$');
commit;
