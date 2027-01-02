-- Bonjour Français | Chỉ chạy một lần trên dự án mới.
begin;
-- Run once, as the owner, before 003_catalog. No service key in the app.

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

-- Generated from the shared question bank.
insert into public.bf_catalog(id,lesson,level,chapter,core,skill,solutions) values
('alphabet-mc','alphabet','A0',1,true,'Ngữ pháp',array['j']),
('alphabet-word','alphabet','A0',1,true,'Từ vựng',array['họ hoặc tên']),
('alphabet-fill','alphabet','A0',1,true,'Ngữ pháp',array['h']),
('alphabet-order','alphabet','A0',1,true,'Đọc',array['tu peux épeler ton prénom','tu peux epeler ton prenom']),
('alphabet-dict','alphabet','A0',1,true,'Nghe',array['oui l-i-n-h']),
('accents-mc','accents','A0',1,true,'Ngữ pháp',array['dấu sắc']),
('accents-word','accents','A0',1,true,'Từ vựng',array['trà']),
('accents-fill','accents','A0',1,true,'Ngữ pháp',array['ë','e']),
('accents-order','accents','A0',1,true,'Đọc',array['tu veux un café','tu veux un cafe']),
('accents-dict','accents','A0',1,true,'Nghe',array['je préfère le thé','je prefere le the']),
('sons-mc','sons','A0',1,true,'Ngữ pháp',array['roue']),
('sons-word','sons','A0',1,true,'Từ vựng',array['bánh xe']),
('sons-fill','sons','A0',1,true,'Ngữ pháp',array['ou']),
('sons-order','sons','A0',1,true,'Đọc',array['tu habites dans cette rue']),
('sons-dict','sons','A0',1,true,'Nghe',array['oui au numéro douze','oui au numero douze']),
('nasal-mc','nasal','A0',1,true,'Ngữ pháp',array['nom']),
('nasal-word','nasal','A0',1,true,'Từ vựng',array['ngon']),
('nasal-fill','nasal','A0',1,true,'Ngữ pháp',array['ain']),
('nasal-order','nasal','A0',1,true,'Đọc',array['le pain est bon']),
('nasal-dict','nasal','A0',1,true,'Nghe',array['oui il est excellent']),
('final-mc','final','A0',1,true,'Ngữ pháp',array['bus']),
('final-word','final','A0',1,true,'Từ vựng',array['lớn (giống đực)']),
('final-fill','final','A0',1,true,'Ngữ pháp',array['e']),
('final-order','final','A0',1,true,'Đọc',array['tu vois le petit chat']),
('final-dict','final','A0',1,true,'Nghe',array['oui il dort']),
('liaison-mc','liaison','A0',2,true,'Ngữ pháp',array['l''école']),
('liaison-word','liaison','A0',2,true,'Từ vựng',array['những người bạn']),
('liaison-fill','liaison','A0',2,true,'Ngữ pháp',array['z']),
('liaison-order','liaison','A0',2,true,'Đọc',array['les amis de mai arrivent']),
('liaison-dict','liaison','A0',2,true,'Nghe',array['oui ils arrivent ensemble']),
('salut-mc','salut','A0',2,true,'Ngữ pháp',array['bonsoir']),
('salut-word','salut','A0',2,true,'Từ vựng',array['chào buổi tối']),
('salut-fill','salut','A0',2,true,'Ngữ pháp',array['demain']),
('salut-order','salut','A0',2,true,'Đọc',array['bonjour madame']),
('salut-dict','salut','A0',2,true,'Nghe',array['bonjour comment ça va','bonjour comment ca va']),
('intro-mc','intro','A0',2,true,'Ngữ pháp',array['tu t''appelles comment']),
('intro-word','intro','A0',2,true,'Từ vựng',array['rất vui được gặp bạn (nam nói)']),
('intro-fill','intro','A0',2,true,'Ngữ pháp',array['m''appelle']),
('intro-order','intro','A0',2,true,'Đọc',array['comment tu t''appelles']),
('intro-dict','intro','A0',2,true,'Nghe',array['je m''appelle lan']),
('numbers-mc','numbers','A0',2,true,'Ngữ pháp',array['75']),
('numbers-word','numbers','A0',2,true,'Từ vựng',array['mười']),
('numbers-fill','numbers','A0',2,true,'Ngữ pháp',array['quatre-vingts']),
('numbers-order','numbers','A0',2,true,'Đọc',array['ça coûte combien','ca coute combien']),
('numbers-dict','numbers','A0',2,true,'Nghe',array['quatre-vingt-dix euros']),
('date-mc','date','A0',2,true,'Ngữ pháp',array['le premier mai']),
('date-word','date','A0',2,true,'Từ vựng',array['tháng một']),
('date-fill','date','A0',2,true,'Ngữ pháp',array['juillet']),
('date-order','date','A0',2,true,'Đọc',array['on est quel jour']),
('date-dict','date','A0',2,true,'Nghe',array['on est lundi']),
('heure-mc','heure','A0',3,true,'Ngữ pháp',array['9 giờ 15']),
('heure-word','heure','A0',3,true,'Từ vựng',array['mười hai giờ trưa']),
('heure-fill','heure','A0',3,true,'Ngữ pháp',array['une']),
('heure-order','heure','A0',3,true,'Đọc',array['quelle heure est-il']),
('heure-dict','heure','A0',3,true,'Nghe',array['il est huit heures et demie']),
('couleurs-mc','couleurs','A0',3,true,'Ngữ pháp',array['deux robes vertes']),
('couleurs-word','couleurs','A0',3,true,'Từ vựng',array['đỏ']),
('couleurs-fill','couleurs','A0',3,true,'Ngữ pháp',array['blanche']),
('couleurs-order','couleurs','A0',3,true,'Đọc',array['tu préfères quelle couleur','tu preferes quelle couleur']),
('couleurs-dict','couleurs','A0',3,true,'Nghe',array['je préfère le bleu','je prefere le bleu']),
('famille-mc','famille','A0',3,true,'Ngữ pháp',array['mes']),
('famille-word','famille','A0',3,true,'Từ vựng',array['mẹ']),
('famille-fill','famille','A0',3,true,'Ngữ pháp',array['mon']),
('famille-order','famille','A0',3,true,'Đọc',array['qui est cette femme']),
('famille-dict','famille','A0',3,true,'Nghe',array['c''est ma sœur','c''est ma soeur']),
('pays-mc','pays','A0',3,true,'Ngữ pháp',array['je suis vietnamienne']),
('pays-word','pays','A0',3,true,'Từ vựng',array['nước việt nam']),
('pays-fill','pays','A0',3,true,'Ngữ pháp',array['en']),
('pays-order','pays','A0',3,true,'Đọc',array['tu habites en france']),
('pays-dict','pays','A0',3,true,'Nghe',array['non j''habite au vietnam']),
('objets-mc','objets','A0',3,true,'Ngữ pháp',array['ce sont des clés']),
('objets-word','objets','A0',3,true,'Từ vựng',array['chìa khóa']),
('objets-fill','objets','A0',3,true,'Ngữ pháp',array['est']),
('objets-order','objets','A0',3,true,'Đọc',array['qu''est-ce que c''est']),
('objets-dict','objets','A0',3,true,'Nghe',array['c''est un stylo']),
('pronoms-mc','pronoms','A0',4,true,'Ngữ pháp',array['elles']),
('pronoms-word','pronoms','A0',4,true,'Từ vựng',array['bạn (lịch sự) hoặc các bạn']),
('pronoms-fill','pronoms','A0',4,true,'Ngữ pháp',array['nous']),
('pronoms-order','pronoms','A0',4,true,'Đọc',array['vous êtes de paris','vous etes de paris']),
('pronoms-dict','pronoms','A0',4,true,'Nghe',array['oui et vous']),
('genre-mc','genre','A0',4,true,'Ngữ pháp',array['problème']),
('genre-word','genre','A0',4,true,'Từ vựng',array['ngôi nhà']),
('genre-fill','genre','A0',4,true,'Ngữ pháp',array['une']),
('genre-order','genre','A0',4,true,'Đọc',array['c''est une maison']),
('genre-dict','genre','A0',4,true,'Nghe',array['non c''est un musée','non c''est un musee']),
('articles-mc','articles','A0',4,true,'Ngữ pháp',array['la photo']),
('articles-word','articles','A0',4,true,'Từ vựng',array['bức ảnh']),
('articles-fill','articles','A0',4,true,'Ngữ pháp',array['des']),
('articles-order','articles','A0',4,true,'Đọc',array['tu as un vélo','tu as un velo']),
('articles-dict','articles','A0',4,true,'Nghe',array['oui le vélo est dans la cour','oui le velo est dans la cour']),
('etre-mc','etre','A0',4,true,'Ngữ pháp',array['j''ai dix-huit ans']),
('etre-word','etre','A0',4,true,'Từ vựng',array['có']),
('etre-fill','etre','A0',4,true,'Ngữ pháp',array['sommes']),
('etre-order','etre','A0',4,true,'Đọc',array['tu as quel âge','tu as quel age']),
('etre-dict','etre','A0',4,true,'Nghe',array['j''ai vingt ans']),
('phrase-mc','phrase','A0',4,true,'Ngữ pháp',array['lan aime la musique']),
('phrase-word','phrase','A0',4,true,'Từ vựng',array['âm nhạc']),
('phrase-fill','phrase','A0',4,true,'Ngữ pháp',array['aime']),
('phrase-order','phrase','A0',4,true,'Đọc',array['tu aimes la musique']),
('phrase-dict','phrase','A0',4,true,'Nghe',array['oui j''écoute souvent du jazz','oui j''ecoute souvent du jazz']),
('repet-mc','repet','A0',5,true,'Ngữ pháp',array['pouvez-vous répéter']),
('repet-word','repet','A0',5,true,'Từ vựng',array['chậm rãi']),
('repet-fill','repet','A0',5,true,'Ngữ pháp',array['répéter','repeter']),
('repet-order','repet','A0',5,true,'Đọc',array['vous pouvez répéter','vous pouvez repeter']),
('repet-dict','repet','A0',5,true,'Nghe',array['oui bien sûr','oui bien sur']),
('contact-mc','contact','A0',5,true,'Ngữ pháp',array['quel']),
('contact-word','contact','A0',5,true,'Từ vựng',array['điện thoại']),
('contact-fill','contact','A0',5,true,'Ngữ pháp',array['zéro sept','zero sept']),
('contact-order','contact','A0',5,true,'Đọc',array['quel est votre numéro','quel est votre numero']),
('contact-dict','contact','A0',5,true,'Nghe',array['je vous donne mon portable']),
('boulangerie-mc','boulangerie','A0',5,true,'Ngữ pháp',array['trois croissants']),
('boulangerie-word','boulangerie','A0',5,true,'Từ vựng',array['bánh sừng bò']),
('boulangerie-fill','boulangerie','A0',5,true,'Ngữ pháp',array['une']),
('boulangerie-order','boulangerie','A0',5,true,'Đọc',array['vous voulez combien de baguettes']),
('boulangerie-dict','boulangerie','A0',5,true,'Nghe',array['deux baguettes s''il vous plaît','deux baguettes s''il vous plait']),
('rdv-mc','rdv','A0',5,true,'Ngữ pháp',array['derrière']),
('rdv-word','rdv','A0',5,true,'Từ vựng',array['phía sau']),
('rdv-fill','rdv','A0',5,true,'Ngữ pháp',array['ou']),
('rdv-order','rdv','A0',5,true,'Đọc',array['on se retrouve où','on se retrouve ou']),
('rdv-dict','rdv','A0',5,true,'Nghe',array['devant la poste']),
('perdu-mc','perdu','A0',5,true,'Ngữ pháp',array['ces']),
('perdu-word','perdu','A0',5,true,'Từ vựng',array['mũ có vành']),
('perdu-fill','perdu','A0',5,true,'Ngữ pháp',array['noire']),
('perdu-order','perdu','A0',5,true,'Đọc',array['vous cherchez quelque chose']),
('perdu-dict','perdu','A0',5,true,'Nghe',array['je cherche ma veste']),
('etudes-mc','etudes','A1',1,true,'Ngữ pháp',array['étudient']),
('etudes-word','etudes','A1',1,true,'Từ vựng',array['sinh viên nam']),
('etudes-fill','etudes','A1',1,true,'Ngữ pháp',array['parlons']),
('etudes-order','etudes','A1',1,true,'Đọc',array['vous étudiez quoi','vous etudiez quoi']),
('etudes-dict','etudes','A1',1,true,'Nghe',array['nous étudions le droit','nous etudions le droit']),
('logement-mc','logement','A1',1,true,'Ngữ pháp',array['sur']),
('logement-word','logement','A1',1,true,'Từ vựng',array['phòng khách']),
('logement-fill','logement','A1',1,true,'Ngữ pháp',array['chez']),
('logement-order','logement','A1',1,true,'Đọc',array['il y a combien de chambres']),
('logement-dict','logement','A1',1,true,'Nghe',array['il y a deux chambres']),
('repas-mc','repas','A1',1,true,'Ngữ pháp',array['de l''eau']),
('repas-word','repas','A1',1,true,'Từ vựng',array['súp']),
('repas-fill','repas','A1',1,true,'Ngữ pháp',array['de']),
('repas-order','repas','A1',1,true,'Đọc',array['vous prenez de la soupe']),
('repas-dict','repas','A1',1,true,'Nghe',array['non je voudrais du riz']),
('mode-mc','mode','A1',1,true,'Ngữ pháp',array['ces']),
('mode-word','mode','A1',1,true,'Từ vựng',array['váy liền']),
('mode-fill','mode','A1',1,true,'Ngữ pháp',array['choisissons']),
('mode-order','mode','A1',1,true,'Đọc',array['vous choisissez quelle taille']),
('mode-dict','mode','A1',1,true,'Nghe',array['je choisis cette robe en taille m']),
('ville-mc','ville','A1',1,true,'Ngữ pháp',array['au']),
('ville-word','ville','A1',1,true,'Từ vựng',array['chợ']),
('ville-fill','ville','A1',1,true,'Ngữ pháp',array['du']),
('ville-order','ville','A1',1,true,'Đọc',array['vous allez à la gare','vous allez a la gare']),
('ville-dict','ville','A1',1,true,'Nghe',array['oui je prends le métro','oui je prends le metro']),
('metier-mc','metier','A1',2,true,'Ngữ pháp',array['c''est mon frère']),
('metier-word','metier','A1',2,true,'Từ vựng',array['bác sĩ']),
('metier-fill','metier','A1',2,true,'Ngữ pháp',array['est']),
('metier-order','metier','A1',2,true,'Đọc',array['que fait ta sœur','que fait ta soeur']),
('metier-dict','metier','A1',2,true,'Nghe',array['elle est médecin','elle est medecin']),
('routine-mc','routine','A1',2,true,'Ngữ pháp',array['vous vous levez tôt']),
('routine-word','routine','A1',2,true,'Từ vựng',array['đi ngủ']),
('routine-fill','routine','A1',2,true,'Ngữ pháp',array['se']),
('routine-order','routine','A1',2,true,'Đọc',array['tu te lèves à quelle heure','tu te leves a quelle heure']),
('routine-dict','routine','A1',2,true,'Nghe',array['je me lève à six heures','je me leve a six heures']),
('loisir-mc','loisir','A1',2,true,'Ngữ pháp',array['je dois étudier']),
('loisir-word','loisir','A1',2,true,'Từ vựng',array['đi chơi']),
('loisir-fill','loisir','A1',2,true,'Ngữ pháp',array['venir']),
('loisir-order','loisir','A1',2,true,'Đọc',array['est-ce que tu veux sortir']),
('loisir-dict','loisir','A1',2,true,'Nghe',array['je ne peux pas venir']),
('meteo-mc','meteo','A1',2,true,'Ngữ pháp',array['il vient de pleuvoir']),
('meteo-word','meteo','A1',2,true,'Từ vựng',array['mặt trời']),
('meteo-fill','meteo','A1',2,true,'Ngữ pháp',array['allons']),
('meteo-order','meteo','A1',2,true,'Đọc',array['quel temps va-t-il faire']),
('meteo-dict','meteo','A1',2,true,'Nghe',array['il va faire beau']),
('hier-mc','hier','A1',2,true,'Ngữ pháp',array['tournez à gauche']),
('hier-word','hier','A1',2,true,'Từ vựng',array['hôm qua']),
('hier-fill','hier','A1',2,true,'Ngữ pháp',array['visité','visite']),
('hier-order','hier','A1',2,true,'Đọc',array['tu as visité le musée','tu as visite le musee']),
('hier-dict','hier','A1',2,true,'Nghe',array['oui j''ai adoré la visite','oui j''ai adore la visite']),
('cantine-mc','cantine','A1',3,true,'Ngữ pháp',array['deux tasses de thé']),
('cantine-word','cantine','A1',3,true,'Từ vựng',array['tách']),
('cantine-fill','cantine','A1',3,true,'Ngữ pháp',array['d''']),
('cantine-order','cantine','A1',3,true,'Đọc',array['vous prenez quoi comme boisson']),
('cantine-dict','cantine','A1',3,true,'Nghe',array['un verre de lait merci']),
('horaire-mc','horaire','A1',3,true,'Ngữ pháp',array['si je pars']),
('horaire-word','horaire','A1',3,true,'Từ vựng',array['rảnh']),
('horaire-fill','horaire','A1',3,true,'Ngữ pháp',array['oui']),
('horaire-order','horaire','A1',3,true,'Đọc',array['tu ne viens pas demain']),
('horaire-dict','horaire','A1',3,true,'Nghe',array['si je viens à midi','si je viens a midi']),
('trajets-mc','trajets','A1',3,true,'Ngữ pháp',array['à pied']),
('trajets-word','trajets','A1',3,true,'Từ vựng',array['bằng ô tô']),
('trajets-fill','trajets','A1',3,true,'Ngữ pháp',array['en']),
('trajets-order','trajets','A1',3,true,'Đọc',array['tu vas au travail à pied','tu vas au travail a pied']),
('trajets-dict','trajets','A1',3,true,'Nghe',array['non je prends le tramway']),
('courses-mc','courses','A1',3,true,'Ngữ pháp',array['coûtent']),
('courses-word','courses','A1',3,true,'Từ vựng',array['quả dâu tây']),
('courses-fill','courses','A1',3,true,'Ngữ pháp',array['de']),
('courses-order','courses','A1',3,true,'Đọc',array['combien coûte un kilo de poires','combien coute un kilo de poires']),
('courses-dict','courses','A1',3,true,'Nghe',array['trois euros le kilo']),
('weekend-mc','weekend','A1',3,true,'Ngữ pháp',array['d''abord']),
('weekend-word','weekend','A1',3,true,'Từ vựng',array['sau đó']),
('weekend-fill','weekend','A1',3,true,'Ngữ pháp',array['lu']),
('weekend-order','weekend','A1',3,true,'Đọc',array['vous avez fait quoi dimanche']),
('weekend-dict','weekend','A1',3,true,'Nghe',array['d''abord on a déjeuné chez luc','d''abord on a dejeune chez luc']),
('voyage-mc','voyage','A2',1,true,'Ngữ pháp',array['elles sont arrivées']),
('voyage-word','voyage','A2',1,true,'Từ vựng',array['vé']),
('voyage-fill','voyage','A2',1,true,'Ngữ pháp',array['pris']),
('voyage-order','voyage','A2',1,true,'Đọc',array['quand est-elle partie']),
('voyage-dict','voyage','A2',1,true,'Nghe',array['elle est partie samedi matin']),
('hotel-mc','hotel','A2',1,true,'Ngữ pháp',array['le téléphone a sonné']),
('hotel-word','hotel','A2',1,true,'Từ vựng',array['đêm']),
('hotel-fill','hotel','A2',1,true,'Ngữ pháp',array['était','etait']),
('hotel-order','hotel','A2',1,true,'Đọc',array['que faisiez-vous à minuit','que faisiez-vous a minuit']),
('hotel-dict','hotel','A2',1,true,'Nghe',array['je dormais quand le téléphone a sonné','je dormais quand le telephone a sonne']),
('resto-mc','resto','A2',1,true,'Ngữ pháp',array['je voudrais le menu']),
('resto-word','resto','A2',1,true,'Từ vựng',array['nhân viên phục vụ nam']),
('resto-fill','resto','A2',1,true,'Ngữ pháp',array['pourriez']),
('resto-order','resto','A2',1,true,'Đọc',array['vous désirez autre chose','vous desirez autre chose']),
('resto-dict','resto','A2',1,true,'Nghe',array['nous voudrions l''addition s''il vous plaît','nous voudrions l''addition s''il vous plait']),
('sante-mc','sante','A2',1,true,'Ngữ pháp',array['il y a']),
('sante-word','sante','A2',1,true,'Từ vựng',array['sốt']),
('sante-fill','sante','A2',1,true,'Ngữ pháp',array['pendant']),
('sante-order','sante','A2',1,true,'Đọc',array['depuis quand toussez-vous']),
('sante-dict','sante','A2',1,true,'Nghe',array['je tousse depuis lundi']),
('bureau-mc','bureau','A2',1,true,'Ngữ pháp',array['je leur parle']),
('bureau-word','bureau','A2',1,true,'Từ vựng',array['hồ sơ']),
('bureau-fill','bureau','A2',1,true,'Ngữ pháp',array['la']),
('bureau-order','bureau','A2',1,true,'Đọc',array['tu as appelé léa','tu as appele lea']),
('bureau-dict','bureau','A2',1,true,'Nghe',array['non je lui ai écrit','non je lui ai ecrit']),
('web-mc','web','A2',2,true,'Ngữ pháp',array['j''y vais']),
('web-word','web','A2',2,true,'Từ vựng',array['trực tuyến']),
('web-fill','web','A2',2,true,'Ngữ pháp',array['en']),
('web-order','web','A2',2,true,'Đọc',array['tu regardes des vidéos en ligne','tu regardes des videos en ligne']),
('web-dict','web','A2',2,true,'Nghe',array['oui j''en regarde deux par jour']),
('sport-mc','sport','A2',2,true,'Ngữ pháp',array['mieux']),
('sport-word','sport','A2',2,true,'Từ vựng',array['đội']),
('sport-fill','sport','A2',2,true,'Ngữ pháp',array['meilleure']),
('sport-order','sport','A2',2,true,'Đọc',array['tu joues mieux cette année','tu joues mieux cette annee']),
('sport-dict','sport','A2',2,true,'Nghe',array['oui mon équipe est meilleure','oui mon equipe est meilleure']),
('culture-mc','culture','A2',2,true,'Ngữ pháp',array['qui']),
('culture-word','culture','A2',2,true,'Từ vựng',array['phòng hoặc khán phòng']),
('culture-fill','culture','A2',2,true,'Ngữ pháp',array['où','ou']),
('culture-order','culture','A2',2,true,'Đọc',array['où est la salle que tu cherches','ou est la salle que tu cherches']),
('culture-dict','culture','A2',2,true,'Nghe',array['elle est près du théâtre','elle est pres du theatre']),
('projet-mc','projet','A2',2,true,'Ngữ pháp',array['je ferai attention']),
('projet-word','projet','A2',2,true,'Từ vựng',array['tái chế']),
('projet-fill','projet','A2',2,true,'Ngữ pháp',array['serez']),
('projet-order','projet','A2',2,true,'Đọc',array['comment réduirez-vous les déchets','comment reduirez-vous les dechets']),
('projet-dict','projet','A2',2,true,'Nghe',array['nous recyclerons davantage']),
('relations-mc','relations','A2',2,true,'Ngữ pháp',array['je n''oublie jamais']),
('relations-word','relations','A2',2,true,'Từ vựng',array['tin nhắn']),
('relations-fill','relations','A2',2,true,'Ngữ pháp',array['de']),
('relations-order','relations','A2',2,true,'Đọc',array['pourquoi ne réponds-tu plus','pourquoi ne reponds-tu plus']),
('relations-dict','relations','A2',2,true,'Nghe',array['je suis en train de travailler']),
('retour-mc','retour','A2',3,true,'Ngữ pháp',array['je peux la rendre']),
('retour-word','retour','A2',3,true,'Từ vựng',array['đổi hàng']),
('retour-fill','retour','A2',3,true,'Ngữ pháp',array['les']),
('retour-order','retour','A2',3,true,'Đọc',array['vous voulez garder ce pantalon']),
('retour-dict','retour','A2',3,true,'Nghe',array['je voudrais l''échanger','je voudrais l''echanger']),
('consignes-mc','consignes','A2',3,true,'Ngữ pháp',array['ne l''ouvrez pas']),
('consignes-word','consignes','A2',3,true,'Từ vựng',array['lối ra']),
('consignes-fill','consignes','A2',3,true,'Ngữ pháp',array['éteignez','eteignez']),
('consignes-order','consignes','A2',3,true,'Đọc',array['je ferme la porte']),
('consignes-dict','consignes','A2',3,true,'Nghe',array['non laissez-la ouverte']),
('recette-mc','recette','A2',3,true,'Ngữ pháp',array['il en faut trois cuillères']),
('recette-word','recette','A2',3,true,'Từ vựng',array['thìa']),
('recette-fill','recette','A2',3,true,'Ngữ pháp',array['en']),
('recette-order','recette','A2',3,true,'Đọc',array['combien de farine faut-il']),
('recette-dict','recette','A2',3,true,'Nghe',array['il en faut deux cents grammes']),
('colocation-mc','colocation','A2',3,true,'Ngữ pháp',array['il faut nettoyer la cuisine']),
('colocation-word','colocation','A2',3,true,'Từ vựng',array['việc dọn nhà']),
('colocation-fill','colocation','A2',3,true,'Ngữ pháp',array['devez']),
('colocation-order','colocation','A2',3,true,'Đọc',array['qui doit faire la vaisselle']),
('colocation-dict','colocation','A2',3,true,'Nghe',array['c''est mon tour ce soir']),
('souvenirs-mc','souvenirs','A2',3,true,'Ngữ pháp',array['enfant je pêchais le dimanche']),
('souvenirs-word','souvenirs','A2',3,true,'Từ vựng',array['ngôi làng']),
('souvenirs-fill','souvenirs','A2',3,true,'Ngữ pháp',array['jouions']),
('souvenirs-order','souvenirs','A2',3,true,'Đọc',array['tu allais souvent au village']),
('souvenirs-dict','souvenirs','A2',3,true,'Nghe',array['oui chaque été','oui chaque ete']),
('experience-mc','experience','B1',1,true,'Ngữ pháp',array['le départ du train']),
('experience-word','experience','B1',1,true,'Từ vựng',array['sự chậm trễ']),
('experience-fill','experience','B1',1,true,'Ngữ pháp',array['avais']),
('experience-order','experience','B1',1,true,'Đọc',array['pourquoi as-tu raté ton entretien','pourquoi as-tu rate ton entretien']),
('experience-dict','experience','B1',1,true,'Nghe',array['le train était déjà parti à mon arrivée','le train etait deja parti a mon arrivee']),
('orientation-mc','orientation','B1',1,true,'Ngữ pháp',array['changerais']),
('orientation-word','orientation','B1',1,true,'Từ vựng',array['kỳ thực tập']),
('orientation-fill','orientation','B1',1,true,'Ngữ pháp',array['avions']),
('orientation-order','orientation','B1',1,true,'Đọc',array['que ferais-tu si tu avais le choix']),
('orientation-dict','orientation','B1',1,true,'Nghe',array['je suivrais une formation en informatique']),
('societe-mc','societe','B1',1,true,'Ngữ pháp',array['soyez']),
('societe-word','societe','B1',1,true,'Từ vựng',array['tình nguyện viên nam']),
('societe-fill','societe','B1',1,true,'Ngữ pháp',array['fasses']),
('societe-order','societe','B1',1,true,'Đọc',array['que proposes-tu pour aider les familles']),
('societe-dict','societe','B1',1,true,'Nghe',array['il faut que chacun fasse un effort']),
('media-mc','media','B1',1,true,'Ngữ pháp',array['il a dit qu''il était malade']),
('media-word','media','B1',1,true,'Từ vựng',array['nguồn tin']),
('media-fill','media','B1',1,true,'Ngữ pháp',array['viendrait']),
('media-order','media','B1',1,true,'Đọc',array['qu''a annoncé la mairie','qu''a annonce la mairie']),
('media-dict','media','B1',1,true,'Nghe',array['elle a annoncé que la route serait fermée','elle a annonce que la route serait fermee']),
('science-mc','science','B1',1,true,'Ngữ pháp',array['testée']),
('science-word','science','B1',1,true,'Từ vựng',array['phương pháp']),
('science-fill','science','B1',1,true,'Ngữ pháp',array['publiés','publies']),
('science-order','science','B1',1,true,'Đọc',array['les données ont-elles été vérifiées','les donnees ont-elles ete verifiees']),
('science-dict','science','B1',1,true,'Nghe',array['oui elles ont été vérifiées par deux équipes','oui elles ont ete verifiees par deux equipes']),
('eco-mc','eco','B1',2,true,'Ngữ pháp',array['en faisant']),
('eco-word','eco','B1',2,true,'Từ vựng',array['ô nhiễm']),
('eco-fill','eco','B1',2,true,'Ngữ pháp',array['prenant']),
('eco-order','eco','B1',2,true,'Đọc',array['comment peut-on limiter la pollution']),
('eco-dict','eco','B1',2,true,'Nghe',array['on peut agir en prenant le bus']),
('livres-mc','livres','B1',2,true,'Ngữ pháp',array['dont']),
('livres-word','livres','B1',2,true,'Từ vựng',array['tác giả']),
('livres-fill','livres','B1',2,true,'Ngữ pháp',array['laquelle']),
('livres-order','livres','B1',2,true,'Đọc',array['quel est le roman dont tu parlais']),
('livres-dict','livres','B1',2,true,'Nghe',array['c''est celui que tu m''as offert']),
('prevent-mc','prevent','B1',2,true,'Ngữ pháp',array['rester']),
('prevent-word','prevent','B1',2,true,'Từ vựng',array['phòng ngừa']),
('prevent-fill','prevent','B1',2,true,'Ngữ pháp',array['puisses']),
('prevent-order','prevent','B1',2,true,'Đọc',array['pourquoi organisez-vous cet atelier']),
('prevent-dict','prevent','B1',2,true,'Nghe',array['pour que les élèves comprennent le rôle du sommeil','pour que les eleves comprennent le role du sommeil']),
('debattre-mc','debattre','B1',2,true,'Ngữ pháp',array['soit']),
('debattre-word','debattre','B1',2,true,'Từ vựng',array['ưu điểm']),
('debattre-fill','debattre','B1',2,true,'Ngữ pháp',array['est']),
('debattre-order','debattre','B1',2,true,'Đọc',array['es-tu favorable au télétravail','es-tu favorable au teletravail']),
('debattre-dict','debattre','B1',2,true,'Nghe',array['oui même si le contact me manque','oui meme si le contact me manque']),
('avis-mc','avis','B1',2,true,'Ngữ pháp',array['donc']),
('avis-word','avis','B1',2,true,'Từ vựng',array['tuy nhiên']),
('avis-fill','avis','B1',2,true,'Ngữ pháp',array['avis']),
('avis-order','avis','B1',2,true,'Đọc',array['faut-il limiter les voitures en ville']),
('avis-dict','avis','B1',2,true,'Nghe',array['à mon avis il faut surtout améliorer les transports publics','a mon avis il faut surtout ameliorer les transports publics']),
('concertation-mc','concertation','B1',3,true,'Ngữ pháp',array['soient']),
('concertation-word','concertation','B1',3,true,'Từ vựng',array['đề xuất']),
('concertation-fill','concertation','B1',3,true,'Ngữ pháp',array['lise']),
('concertation-order','concertation','B1',3,true,'Đọc',array['accepteriez-vous de déplacer la réunion','accepteriez-vous de deplacer la reunion']),
('concertation-dict','concertation','B1',3,true,'Nghe',array['oui à condition que chacun puisse venir','oui a condition que chacun puisse venir']),
('budget-mc','budget','B1',3,true,'Ngữ pháp',array['grâce à']),
('budget-word','budget','B1',3,true,'Từ vựng',array['mức giá']),
('budget-fill','budget','B1',3,true,'Ngữ pháp',array['du']),
('budget-order','budget','B1',3,true,'Đọc',array['pourquoi avez-vous changé de fournisseur','pourquoi avez-vous change de fournisseur']),
('budget-dict','budget','B1',3,true,'Nghe',array['à cause des frais de livraison','a cause des frais de livraison']),
('distance-mc','distance','B1',3,true,'Ngữ pháp',array['il me demande où j''habite']),
('distance-word','distance','B1',3,true,'Từ vựng',array['nói rõ']),
('distance-fill','distance','B1',3,true,'Ngữ pháp',array['si']),
('distance-order','distance','B1',3,true,'Đọc',array['que demande la responsable']),
('distance-dict','distance','B1',3,true,'Nghe',array['elle demande si nous sommes disponibles']),
('benevolat-mc','benevolat','B1',3,true,'Ngữ pháp',array['avoir rangé']),
('benevolat-word','benevolat','B1',3,true,'Từ vựng',array['khoản quyên tặng']),
('benevolat-fill','benevolat','B1',3,true,'Ngữ pháp',array['arrivées','arrivees']),
('benevolat-order','benevolat','B1',3,true,'Đọc',array['quand avez-vous distribué les vêtements','quand avez-vous distribue les vetements']),
('benevolat-dict','benevolat','B1',3,true,'Nghe',array['après avoir trié les dons','apres avoir trie les dons']),
('nuance-mc','nuance','B1',3,true,'Ngữ pháp',array['soit']),
('nuance-word','nuance','B1',3,true,'Từ vựng',array['thuyết phục']),
('nuance-fill','nuance','B1',3,true,'Ngữ pháp',array['a']),
('nuance-order','nuance','B1',3,true,'Đọc',array['cette mesure vous semble efficace']),
('nuance-dict','nuance','B1',3,true,'Nghe',array['je doute qu''elle suffise']),
('alphabet-listen','alphabet','A0',1,false,'Nghe',array['linh']),
('accents-listen','accents','A0',1,false,'Nghe',array['trà']),
('sons-listen','sons','A0',1,false,'Nghe',array['12']),
('nasal-listen','nasal','A0',1,false,'Nghe',array['rất ngon']),
('final-listen','final','A0',1,false,'Nghe',array['ngủ']),
('liaison-listen','liaison','A0',2,false,'Nghe',array['cùng nhau']),
('salut-listen','salut','A0',2,false,'Nghe',array['sức khỏe của người kia']),
('intro-listen','intro','A0',2,false,'Nghe',array['lan']),
('numbers-listen','numbers','A0',2,false,'Nghe',array['90 euro']),
('date-listen','date','A0',2,false,'Nghe',array['thứ hai']),
('heure-listen','heure','A0',3,false,'Nghe',array['8 giờ 30']),
('couleurs-listen','couleurs','A0',3,false,'Nghe',array['xanh dương']),
('famille-listen','famille','A0',3,false,'Nghe',array['chị hoặc em gái']),
('pays-listen','pays','A0',3,false,'Nghe',array['việt nam']),
('objets-listen','objets','A0',3,false,'Nghe',array['một cây bút mực']),
('pronoms-listen','pronoms','A0',4,false,'Nghe',array['paris']),
('genre-listen','genre','A0',4,false,'Nghe',array['bảo tàng']),
('articles-listen','articles','A0',4,false,'Nghe',array['trong sân']),
('etre-listen','etre','A0',4,false,'Nghe',array['20']),
('phrase-listen','phrase','A0',4,false,'Nghe',array['jazz']),
('repet-listen','repet','A0',5,false,'Nghe',array['buổi trưa']),
('contact-listen','contact','A0',5,false,'Nghe',array['07']),
('boulangerie-listen','boulangerie','A0',5,false,'Nghe',array['ba']),
('rdv-listen','rdv','A0',5,false,'Nghe',array['bưu điện']),
('perdu-listen','perdu','A0',5,false,'Nghe',array['đen']),
('etudes-listen','etudes','A1',1,false,'Nghe',array['luật']),
('logement-listen','logement','A1',1,false,'Nghe',array['hai']),
('repas-listen','repas','A1',1,false,'Nghe',array['cơm']),
('mode-listen','mode','A1',1,false,'Nghe',array['m']),
('ville-listen','ville','A1',1,false,'Nghe',array['tàu điện ngầm']),
('metier-listen','metier','A1',2,false,'Nghe',array['chị hoặc em gái người trả lời']),
('routine-listen','routine','A1',2,false,'Nghe',array['6 giờ']),
('loisir-listen','loisir','A1',2,false,'Nghe',array['không thể tới']),
('meteo-listen','meteo','A1',2,false,'Nghe',array['trời đẹp']),
('hier-listen','hier','A1',2,false,'Nghe',array['rất thích']),
('cantine-listen','cantine','A1',3,false,'Nghe',array['một bình nước']),
('horaire-listen','horaire','A1',3,false,'Nghe',array['11 giờ']),
('trajets-listen','trajets','A1',3,false,'Nghe',array['5 phút']),
('courses-listen','courses','A1',3,false,'Nghe',array['6 euro']),
('weekend-listen','weekend','A1',3,false,'Nghe',array['đi dạo']),
('voyage-listen','voyage','A2',1,false,'Nghe',array['sáng thứ bảy']),
('hotel-listen','hotel','A2',1,false,'Nghe',array['điện thoại reo']),
('resto-listen','resto','A2',1,false,'Nghe',array['hóa đơn']),
('sante-listen','sante','A2',1,false,'Nghe',array['từ thứ hai']),
('bureau-listen','bureau','A2',1,false,'Nghe',array['viết cho cô ấy']),
('web-listen','web','A2',2,false,'Nghe',array['hai']),
('sport-listen','sport','A2',2,false,'Nghe',array['đã tốt hơn']),
('culture-listen','culture','A2',2,false,'Nghe',array['nhà hát']),
('projet-listen','projet','A2',2,false,'Nghe',array['tái chế']),
('relations-listen','relations','A2',2,false,'Nghe',array['đang làm việc']),
('retour-listen','retour','A2',3,false,'Nghe',array['đổi quần']),
('consignes-listen','consignes','A2',3,false,'Nghe',array['tắt đèn']),
('recette-listen','recette','A2',3,false,'Nghe',array['một thìa']),
('colocation-listen','colocation','A2',3,false,'Nghe',array['cả hai cùng làm']),
('souvenirs-listen','souvenirs','A2',3,false,'Nghe',array['hai lần']),
('experience-listen','experience','B1',1,false,'Nghe',array['tàu đã chạy']),
('orientation-listen','orientation','B1',1,false,'Nghe',array['tin học']),
('societe-listen','societe','B1',1,false,'Nghe',array['mỗi người']),
('media-listen','media','B1',1,false,'Nghe',array['đường sẽ đóng']),
('science-listen','science','B1',1,false,'Nghe',array['hai nhóm']),
('eco-listen','eco','B1',2,false,'Nghe',array['đi xe buýt']),
('livres-listen','livres','B1',2,false,'Nghe',array['được người đối diện tặng']),
('prevent-listen','prevent','B1',2,false,'Nghe',array['giúp hiểu vai trò giấc ngủ']),
('debattre-listen','debattre','B1',2,false,'Nghe',array['ủng hộ nhưng nhớ giao tiếp']),
('avis-listen','avis','B1',2,false,'Nghe',array['cải thiện giao thông công cộng']),
('concertation-listen','concertation','B1',3,false,'Nghe',array['hỏi ý kiến phụ huynh']),
('budget-listen','budget','B1',3,false,'Nghe',array['phí giao hàng']),
('distance-listen','distance','B1',3,false,'Nghe',array['nhóm có rảnh vào thứ năm tới không']),
('benevolat-listen','benevolat','B1',3,false,'Nghe',array['áo khoác dài']),
('nuance-listen','nuance','B1',3,false,'Nghe',array['bổ sung thêm']),
('repet-read','repet','A0',5,false,'Đọc',array['mai']),
('contact-read','contact','A0',5,false,'Đọc',array['sau 18 giờ']),
('boulangerie-read','boulangerie','A0',5,false,'Đọc',array['3 euro']),
('rdv-read','rdv','A0',5,false,'Đọc',array['thăm bảo tàng']),
('perdu-read','perdu','A0',5,false,'Đọc',array['paul']),
('cantine-read','cantine','A1',3,false,'Đọc',array['le jus d''orange']),
('horaire-read','horaire','A1',3,false,'Đọc',array['vendredi à 18 h']),
('trajets-read','trajets','A1',3,false,'Đọc',array['au terminus']),
('courses-read','courses','A1',3,false,'Đọc',array['acheter trois kilos de poires']),
('weekend-read','weekend','A1',3,false,'Đọc',array['pour leur mère']),
('retour-read','retour','A2',3,false,'Đọc',array['envoyer une photo']),
('consignes-read','consignes','A2',3,false,'Đọc',array['le peintre va revenir']),
('recette-read','recette','A2',3,false,'Đọc',array['si la pâte est trop épaisse']),
('colocation-read','colocation','A2',3,false,'Đọc',array['de la cuisine']),
('souvenirs-read','souvenirs','A2',3,false,'Đọc',array['des photos de la mère']),
('concertation-read','concertation','B1',3,false,'Đọc',array['pour permettre à davantage de parents de participer']),
('budget-read','budget','B1',3,false,'Đọc',array['un atelier mensuel pour ses élèves']),
('distance-read','distance','B1',3,false,'Đọc',array['obtenir l''accord des intervenants']),
('benevolat-read','benevolat','B1',3,false,'Đọc',array['on les a utilisés pour un atelier']),
('nuance-read','nuance','B1',3,false,'Đọc',array['plusieurs changements ont eu lieu en même temps']),
('intro-read','intro','A0',2,false,'Đọc',array['chị gái']),
('heure-read','heure','A0',3,false,'Đọc',array['8 giờ 30']),
('logement-read','logement','A1',1,false,'Đọc',array['le matin']),
('loisir-read','loisir','A1',2,false,'Đọc',array['les enfants']),
('voyage-read','voyage','A2',1,false,'Đọc',array['contacter le guichet']),
('sport-read','sport','A2',2,false,'Đọc',array['elle a reçu des conseils']),
('debattre-read','debattre','B1',2,false,'Đọc',array['deux jours de présence commune']),
('eco-read','eco','B1',2,false,'Đọc',array['autoriser les livraisons le matin']),
('alphabet-pairs','alphabet','A0',1,false,'Từ vựng',array['le prénom → tên gọi le nom → họ hoặc tên l''alphabet → bảng chữ cái épeler → đánh vần']),
('accents-pairs','accents','A0',1,false,'Từ vựng',array['le café → cà phê le thé → trà la fête → buổi lễ noël → giáng sinh']),
('sons-pairs','sons','A0',1,false,'Từ vựng',array['la rue → con phố la roue → bánh xe tout → tất cả tu → bạn (thân mật)']),
('nasal-pairs','nasal','A0',1,false,'Từ vựng',array['le pain → bánh mì bon → ngon sans → không có le vin → rượu vang']),
('final-pairs','final','A0',1,false,'Từ vựng',array['petit → nhỏ (giống đực) grand → lớn (giống đực) le bus → xe buýt le chat → con mèo']),
('liaison-pairs','liaison','A0',2,false,'Từ vựng',array['l''ami → người bạn nam les amis → những người bạn l''école → trường học le héros → người hùng']),
('salut-pairs','salut','A0',2,false,'Từ vựng',array['bonjour → xin chào bonsoir → chào buổi tối au revoir → tạm biệt à demain → hẹn ngày mai']),
('intro-pairs','intro','A0',2,false,'Từ vựng',array['je m''appelle → tôi tên là enchanté → rất vui được gặp bạn (nam nói) comment → thế nào et toi → còn bạn']),
('numbers-pairs','numbers','A0',2,false,'Từ vựng',array['zéro → số không dix → mười vingt → hai mươi cent → một trăm']),
('date-pairs','date','A0',2,false,'Từ vựng',array['lundi → thứ hai janvier → tháng một le mois → tháng le jour → ngày']),
('heure-pairs','heure','A0',3,false,'Từ vựng',array['une heure → một giờ midi → mười hai giờ trưa minuit → nửa đêm et demie → rưỡi (sau heure)']),
('couleurs-pairs','couleurs','A0',3,false,'Từ vựng',array['bleu → xanh dương rouge → đỏ vert → xanh lá blanc → trắng']),
('famille-pairs','famille','A0',3,false,'Từ vựng',array['le père → bố la mère → mẹ la sœur → chị hoặc em gái le frère → anh hoặc em trai']),
('pays-pairs','pays','A0',3,false,'Từ vựng',array['la france → nước pháp le vietnam → nước việt nam français → thuộc pháp (giống đực) vietnamienne → thuộc việt nam (giống cái)']),
('objets-pairs','objets','A0',3,false,'Từ vựng',array['le stylo → bút mực la clé → chìa khóa le sac → túi xách le livre → cuốn sách']),
('pronoms-pairs','pronoms','A0',4,false,'Từ vựng',array['nous → chúng tôi vous → bạn (lịch sự) hoặc các bạn elle → cô ấy ils → họ (nam hoặc nhóm hỗn hợp)']),
('genre-pairs','genre','A0',4,false,'Từ vựng',array['le musée → bảo tàng la maison → ngôi nhà la table → cái bàn le problème → vấn đề']),
('articles-pairs','articles','A0',4,false,'Từ vựng',array['le vélo → xe đạp la photo → bức ảnh la porte → cửa ra vào la fenêtre → cửa sổ']),
('etre-pairs','etre','A0',4,false,'Từ vựng',array['être → là hoặc ở trạng thái avoir → có un an → một năm fatigué → mệt (giống đực)']),
('phrase-pairs','phrase','A0',4,false,'Từ vựng',array['aimer → yêu thích la musique → âm nhạc parler → nói écouter → lắng nghe']),
('repet-pairs','repet','A0',5,false,'Từ vựng',array['répéter → nhắc lại lentement → chậm rãi comprendre → hiểu merci → cảm ơn']),
('contact-pairs','contact','A0',5,false,'Từ vựng',array['le numéro → số liên lạc le téléphone → điện thoại appeler → gọi điện noter → ghi lại']),
('boulangerie-pairs','boulangerie','A0',5,false,'Từ vựng',array['la baguette → bánh mì dài le croissant → bánh sừng bò la monnaie → tiền lẻ hoặc tiền thừa la boulangerie → tiệm bánh mì']),
('rdv-pairs','rdv','A0',5,false,'Từ vựng',array['devant → phía trước derrière → phía sau le pont → cây cầu la place → quảng trường']),
('perdu-pairs','perdu','A0',5,false,'Từ vựng',array['la veste → áo khoác le chapeau → mũ có vành chercher → tìm kiếm trouver → tìm thấy']),
('etudes-pairs','etudes','A1',1,false,'Từ vựng',array['un cours → buổi học un étudiant → sinh viên nam la bibliothèque → thư viện étudier → học']),
('logement-pairs','logement','A1',1,false,'Từ vựng',array['la chambre → phòng ngủ le salon → phòng khách la cuisine → bếp un appartement → căn hộ']),
('repas-pairs','repas','A1',1,false,'Từ vựng',array['le riz → cơm hoặc gạo la soupe → súp l''eau → nước la pomme → quả táo']),
('mode-pairs','mode','A1',1,false,'Từ vựng',array['le pull → áo len la robe → váy liền les chaussures → giày choisir → lựa chọn']),
('ville-pairs','ville','A1',1,false,'Từ vựng',array['la gare → nhà ga le marché → chợ le métro → tàu điện ngầm le quartier → khu phố']),
('metier-pairs','metier','A1',2,false,'Từ vựng',array['le métier → nghề nghiệp le médecin → bác sĩ la vendeuse → nữ nhân viên bán hàng travailler → làm việc']),
('routine-pairs','routine','A1',2,false,'Từ vựng',array['se lever → thức dậy se coucher → đi ngủ le matin → buổi sáng le soir → buổi tối']),
('loisir-pairs','loisir','A1',2,false,'Từ vựng',array['le cinéma → rạp phim sortir → đi chơi devoir → phải pouvoir → có thể']),
('meteo-pairs','meteo','A1',2,false,'Từ vựng',array['pleuvoir → mưa le soleil → mặt trời il fait froid → trời lạnh demain → ngày mai']),
('hier-pairs','hier','A1',2,false,'Từ vựng',array['visiter → tham quan hier → hôm qua le parc → công viên tourner → rẽ']),
('cantine-pairs','cantine','A1',3,false,'Từ vựng',array['le verre → ly uống nước la tasse → tách le lait → sữa la carafe → bình nước']),
('horaire-pairs','horaire','A1',3,false,'Từ vựng',array['le rendez-vous → cuộc hẹn libre → rảnh avancer → đưa lên sớm hơn reporter → dời sang sau']),
('trajets-pairs','trajets','A1',3,false,'Từ vựng',array['à pied → đi bộ en voiture → bằng ô tô le tramway → tàu điện mặt đất la station → trạm']),
('courses-pairs','courses','A1',3,false,'Từ vựng',array['la poire → quả lê la fraise → quả dâu tây le kilo → ki-lô-gam coûter → có giá']),
('weekend-pairs','weekend','A1',3,false,'Từ vựng',array['d''abord → trước tiên ensuite → sau đó enfin → cuối cùng la promenade → cuộc đi dạo']),
('voyage-pairs','voyage','A2',1,false,'Từ vựng',array['le train → tàu hỏa le billet → vé partir → khởi hành arriver → đến nơi']),
('hotel-pairs','hotel','A2',1,false,'Từ vựng',array['la réception → quầy lễ tân la nuit → đêm sonner → reo dormir → ngủ']),
('resto-pairs','resto','A2',1,false,'Từ vựng',array['le menu → thực đơn le serveur → nhân viên phục vụ nam l''addition → hóa đơn ăn uống réserver → đặt trước']),
('sante-pairs','sante','A2',1,false,'Từ vựng',array['la toux → cơn ho la fièvre → sốt tousser → ho le rhume → cảm lạnh']),
('bureau-pairs','bureau','A2',1,false,'Từ vựng',array['le collègue → đồng nghiệp nam le dossier → hồ sơ joindre → liên hệ được prévenir → báo trước']),
('web-pairs','web','A2',2,false,'Từ vựng',array['le site → trang web en ligne → trực tuyến la vidéo → video le réseau social → mạng xã hội']),
('sport-pairs','sport','A2',2,false,'Từ vựng',array['la course → chạy đua l''équipe → đội le joueur → cầu thủ s''entraîner → tập luyện']),
('culture-pairs','culture','A2',2,false,'Từ vựng',array['le film → bộ phim la salle → phòng hoặc khán phòng l''exposition → triển lãm le théâtre → nhà hát']),
('projet-pairs','projet','A2',2,false,'Từ vựng',array['les déchets → rác thải recycler → tái chế agir → hành động la planète → hành tinh']),
('relations-pairs','relations','A2',2,false,'Từ vựng',array['les voisins → hàng xóm le message → tin nhắn discuter → trò chuyện le contact → sự liên lạc']),
('retour-pairs','retour','A2',3,false,'Từ vựng',array['le ticket de caisse → hóa đơn mua hàng échanger → đổi hàng la taille → cỡ rembourser → hoàn tiền']),
('consignes-pairs','consignes','A2',3,false,'Từ vựng',array['la consigne → chỉ dẫn la sortie → lối ra éteindre → tắt le couloir → hành lang']),
('recette-pairs','recette','A2',3,false,'Từ vựng',array['la farine → bột mì la cuillère → thìa verser → rót hoặc đổ le beurre → bơ']),
('colocation-pairs','colocation','A2',3,false,'Từ vựng',array['la vaisselle → bát đĩa le ménage → việc dọn nhà partager → chia sẻ le colocataire → bạn nam ở ghép']),
('souvenirs-pairs','souvenirs','A2',3,false,'Từ vựng',array['autrefois → ngày trước le village → ngôi làng la rivière → con sông nhỏ se souvenir de → nhớ về']),
('experience-pairs','experience','B1',1,false,'Từ vựng',array['un entretien → buổi phỏng vấn le retard → sự chậm trễ manquer → bỏ lỡ préparer → chuẩn bị']),
('orientation-pairs','orientation','B1',1,false,'Từ vựng',array['la formation → khóa đào tạo le stage → kỳ thực tập le diplôme → văn bằng postuler → ứng tuyển']),
('societe-pairs','societe','B1',1,false,'Từ vựng',array['la solidarité → tinh thần tương trợ le bénévole → tình nguyện viên nam l''association → hội le quartier populaire → khu dân cư bình dân']),
('media-pairs','media','B1',1,false,'Từ vựng',array['la presse → báo chí la source → nguồn tin annoncer → thông báo le lendemain → ngày hôm sau']),
('science-pairs','science','B1',1,false,'Từ vựng',array['la recherche → nghiên cứu la méthode → phương pháp les données → dữ liệu publier → công bố']),
('eco-pairs','eco','B1',2,false,'Từ vựng',array['le trajet → quãng đường đi la pollution → ô nhiễm réduire → cắt giảm les transports en commun → giao thông công cộng']),
('livres-pairs','livres','B1',2,false,'Từ vựng',array['le roman → tiểu thuyết l''auteur → tác giả la lecture → việc đọc le personnage → nhân vật']),
('prevent-pairs','prevent','B1',2,false,'Từ vựng',array['le sommeil → giấc ngủ la prévention → phòng ngừa la santé → sức khỏe se reposer → nghỉ ngơi']),
('debattre-pairs','debattre','B1',2,false,'Từ vựng',array['le débat → cuộc tranh luận un avantage → ưu điểm un inconvénient → nhược điểm pourtant → tuy nhiên']),
('avis-pairs','avis','B1',2,false,'Từ vựng',array['à mon avis → theo tôi cependant → tuy nhiên donc → vì thế un argument → lý lẽ']),
('concertation-pairs','concertation','B1',3,false,'Từ vựng',array['la séance → buổi họp la proposition → đề xuất le délai → thời hạn consulter → tham khảo ý kiến']),
('budget-pairs','budget','B1',3,false,'Từ vựng',array['la dépense → khoản chi le tarif → mức giá le budget → ngân sách économiser → tiết kiệm']),
('distance-pairs','distance','B1',3,false,'Từ vựng',array['la demande → yêu cầu préciser → nói rõ la réponse → câu trả lời disponible → có thời gian hoặc sẵn có']),
('benevolat-pairs','benevolat','B1',3,false,'Từ vựng',array['la collecte → đợt quyên góp le don → khoản quyên tặng trier → phân loại distribuer → phân phát']),
('nuance-pairs','nuance','B1',3,false,'Từ vựng',array['un doute → mối nghi ngờ convaincre → thuyết phục la preuve → bằng chứng en revanche → ngược lại']),
('repet-drill-vn','repet','A0',5,false,'Viết',array['pouvez-vous répéter','pouvez-vous repeter','est-ce que vous pouvez répéter','est-ce que vous pouvez repeter','vous pouvez répéter','vous pouvez repeter','tu peux répéter','tu peux repeter','peux-tu répéter','peux-tu repeter']),
('contact-drill-fr','contact','A0',5,false,'Đọc',array['tôi ghi lại số của anh','toi ghi lai so cua anh','tôi ghi lại số của chị','toi ghi lai so cua chi','tôi ghi số điện thoại của bạn','toi ghi so dien thoai cua ban','tôi ghi lại số điện thoại của bạn','toi ghi lai so dien thoai cua ban']),
('boulangerie-drill-spot','boulangerie','A0',5,false,'Ngữ pháp',array['baguette']),
('rdv-drill-fix','rdv','A0',5,false,'Ngữ pháp',array['où est la poste','ou est la poste']),
('perdu-drill-gap','perdu','A0',5,false,'Nghe',array['chapeau']),
('alphabet-drill-dialog','alphabet','A0',1,false,'Giao tiếp',array['m a i']),
('famille-drill-article','famille','A0',3,false,'Ngữ pháp',array['les']),
('pays-drill-prep','pays','A0',3,false,'Ngữ pháp',array['au']),
('etre-drill-verb','etre','A0',4,false,'Ngữ pháp',array['sont']),
('heure-drill-hear','heure','A0',3,false,'Nghe',array['bảy giờ kém mười']),
('cantine-drill-vn','cantine','A1',3,false,'Viết',array['je voudrais un verre d''eau s''il vous plaît','je voudrais un verre d''eau s''il vous plait','un verre d''eau s''il vous plaît','un verre d''eau s''il vous plait','j''aimerais un verre d''eau s''il vous plaît','j''aimerais un verre d''eau s''il vous plait']),
('horaire-drill-fr','horaire','A1',3,false,'Đọc',array['có chứ tôi có thể đến vào thứ hai','co chu toi co the den vao thu hai','có mình đến được thứ hai','co minh den duoc thu hai','có chứ tôi đến được vào thứ hai','co chu toi den duoc vao thu hai']),
('trajets-drill-spot','trajets','A1',3,false,'Ngữ pháp',array['en']),
('courses-drill-fix','courses','A1',3,false,'Ngữ pháp',array['combien coûtent les pommes','combien coutent les pommes']),
('weekend-drill-gap','weekend','A1',3,false,'Nghe',array['déjeuné','dejeune']),
('metier-drill-dialog','metier','A1',2,false,'Giao tiếp',array['je suis libraire']),
('repas-drill-article','repas','A1',1,false,'Ngữ pháp',array['du']),
('ville-drill-prep','ville','A1',1,false,'Ngữ pháp',array['chez']),
('routine-drill-verb','routine','A1',2,false,'Ngữ pháp',array['vous couchez']),
('loisir-drill-hear','loisir','A1',2,false,'Nghe',array['phải làm việc']),
('retour-drill-vn','retour','A2',3,false,'Viết',array['je voudrais échanger cette robe','je voudrais echanger cette robe','j''aimerais échanger cette robe','j''aimerais echanger cette robe','je veux échanger cette robe','je veux echanger cette robe']),
('consignes-drill-fr','consignes','A2',3,false,'Đọc',array['đừng để chúng ở hành lang','dung de chung o hanh lang','đừng để chúng trong hành lang','dung de chung trong hanh lang','đừng bỏ chúng ngoài hành lang','dung bo chung ngoai hanh lang']),
('recette-drill-spot','recette','A2',3,false,'Ngữ pháp',array['du']),
('colocation-drill-fix','colocation','A2',3,false,'Ngữ pháp',array['nous devons partager les frais']),
('souvenirs-drill-gap','souvenirs','A2',3,false,'Nghe',array['retournions']),
('hotel-drill-dialog','hotel','A2',1,false,'Giao tiếp',array['je peux vous proposer une chambre sur cour']),
('culture-drill-article','culture','A2',2,false,'Ngữ pháp',array['l''']),
('sante-drill-prep','sante','A2',1,false,'Ngữ pháp',array['depuis']),
('projet-drill-verb','projet','A2',2,false,'Ngữ pháp',array['produirez']),
('bureau-drill-hear','bureau','A2',1,false,'Nghe',array['đọc lại hồ sơ']),
('concertation-drill-vn','concertation','B1',3,false,'Viết',array['je suis d''accord à condition que chacun puisse s''exprimer','je suis d''accord a condition que chacun puisse s''exprimer','j''accepte à condition que tout le monde puisse prendre la parole','j''accepte a condition que tout le monde puisse prendre la parole','je suis d''accord à condition que tout le monde puisse s''exprimer','je suis d''accord a condition que tout le monde puisse s''exprimer']),
('budget-drill-fr','budget','B1',3,false,'Đọc',array['nhờ đợt giảm giá này chúng tôi đã có thể khởi hành','nho dot giam gia nay chung toi da co the khoi hanh','nhờ mức giảm này chúng tôi đã có thể đi','nho muc giam nay chung toi da co the di','nhờ được giảm giá chúng tôi đã có thể đi','nho duoc giam gia chung toi da co the di']),
('distance-drill-spot','distance','B1',3,false,'Ngữ pháp',array['habites-tu']),
('benevolat-drill-fix','benevolat','B1',3,false,'Ngữ pháp',array['après être arrivés les bénévoles ont ouvert la salle','apres etre arrives les benevoles ont ouvert la salle']),
('nuance-drill-gap','nuance','B1',3,false,'Nghe',array['soit']),
('debattre-drill-dialog','debattre','B1',2,false,'Giao tiếp',array['c''est vrai mais il peut aussi isoler les salariés']),
('livres-drill-article','livres','B1',2,false,'Ngữ pháp',array['des']),
('eco-drill-prep','eco','B1',2,false,'Ngữ pháp',array['en']),
('science-drill-verb','science','B1',1,false,'Ngữ pháp',array['relues']),
('media-drill-hear','media','B1',1,false,'Nghe',array['đổi giờ mở cửa'])
on conflict(id) do update set solutions=excluded.solutions,lesson=excluded.lesson,level=excluded.level,chapter=excluded.chapter,core=excluded.core,skill=excluded.skill;

-- Read models, sharing the same version and caller's RLS. No second writable copy.

grant select(level,chapter,lesson,core) on public.bf_catalog to authenticated;
create policy course_outline on public.bf_catalog for select to authenticated using ((select public.bf_active()));
create view public.user_settings with (security_invoker=true) as
select user_id,version,created_at,updated_at,payload->'dark' as "dark",payload->'language' as "language",payload->'speed' as "speed",payload->'voice' as "voice",payload->'sound' as "sound",payload->'size' as "size",payload->'strict' as "strict",payload->'translate' as "translate",payload->'remind' as "remind",payload->'zone' as "zone",payload->'tutorMode' as "tutorMode",payload->'tutorLang' as "tutorLang"
from public.user_progress;
revoke all on public.user_settings from public,anon,authenticated;
grant select on public.user_settings to authenticated;
create view public.user_learning_goals with (security_invoker=true) as
select user_id,version,created_at,updated_at,payload->>'level' as level,payload->>'purpose' as purpose,payload->>'target' as target,payload->'goal' as minutes
from public.user_progress;
revoke all on public.user_learning_goals from public,anon,authenticated;
grant select on public.user_learning_goals to authenticated;
create view public.user_lesson_progress with (security_invoker=true) as
select user_id,version,created_at,updated_at,k as lesson,payload->'steps'->k as step,payload->'best'->k as best,payload->'cursor'->k as cursor_pos,payload->'answers'->k as answers
from public.user_progress, jsonb_object_keys(coalesce(payload->'steps','{}') || coalesce(payload->'best','{}')) k;
revoke all on public.user_lesson_progress from public,anon,authenticated;
grant select on public.user_lesson_progress to authenticated;
create view public.user_vocabulary with (security_invoker=true) as
select user_id,version,created_at,updated_at,key as word,value as memory
from public.user_progress, jsonb_each(payload->'memory');
revoke all on public.user_vocabulary from public,anon,authenticated;
grant select on public.user_vocabulary to authenticated;
create view public.user_flashcard_decks with (security_invoker=true) as
select user_id,version,created_at,updated_at,value->>'topic' as deck,count(*) as cards
from public.user_progress, jsonb_array_elements(payload->'custom') group by user_id,version,created_at,updated_at,value->>'topic';
revoke all on public.user_flashcard_decks from public,anon,authenticated;
grant select on public.user_flashcard_decks to authenticated;
create view public.user_review_schedule with (security_invoker=true) as
select user_id,version,created_at,updated_at,key as word,value->'due' as due_ms,value->'interval' as days
from public.user_progress, jsonb_each(payload->'memory');
revoke all on public.user_review_schedule from public,anon,authenticated;
grant select on public.user_review_schedule to authenticated;
create view public.user_daily_activity with (security_invoker=true) as
select user_id,version,created_at,updated_at,key as day,value as activity
from public.user_progress, jsonb_each(payload->'days');
revoke all on public.user_daily_activity from public,anon,authenticated;
grant select on public.user_daily_activity to authenticated;
create view public.user_study_sessions with (security_invoker=true) as
select user_id,version,created_at,updated_at,d.key as day,w.key as category,w.value as seconds
from public.user_progress, jsonb_each(payload->'days') d,jsonb_each(d.value->'work') w;
revoke all on public.user_study_sessions from public,anon,authenticated;
grant select on public.user_study_sessions to authenticated;
create view public.user_writing_submissions with (security_invoker=true) as
select user_id,version,created_at,updated_at,key as task,value as draft
from public.user_progress, jsonb_each(payload->'drafts');
revoke all on public.user_writing_submissions from public,anon,authenticated;
grant select on public.user_writing_submissions to authenticated;
create view public.user_ai_conversations with (security_invoker=true) as
select user_id,version,created_at,updated_at,value as conversation
from public.user_progress, jsonb_array_elements(coalesce(payload->'savedChats','[]') || jsonb_build_array(jsonb_build_object('messages',payload->'chat')));
revoke all on public.user_ai_conversations from public,anon,authenticated;
grant select on public.user_ai_conversations to authenticated;
create view public.user_ai_messages with (security_invoker=true) as
select user_id,version,created_at,updated_at,c.ordinality as thread,m.ordinality as position,m.value as message
from public.user_progress, jsonb_array_elements(coalesce(payload->'savedChats','[]') || jsonb_build_array(jsonb_build_object('messages',payload->'chat'))) with ordinality c,jsonb_array_elements(case when jsonb_typeof(c.value->'messages')='array' then c.value->'messages' else '[]' end) with ordinality m;
revoke all on public.user_ai_messages from public,anon,authenticated;
grant select on public.user_ai_messages to authenticated;
create view public.user_test_results with (security_invoker=true) as
select user_id,version,created_at,updated_at,value as result
from public.user_progress, jsonb_array_elements(coalesce(payload->'tests','[]') || coalesce(payload->'mocks','[]'));
revoke all on public.user_test_results from public,anon,authenticated;
grant select on public.user_test_results to authenticated;
create view public.user_mistakes with (security_invoker=true) as
select user_id,version,created_at,updated_at,value as mistake
from public.user_progress, jsonb_array_elements(payload->'attempts') where value->>'correct'='false';
revoke all on public.user_mistakes from public,anon,authenticated;
grant select on public.user_mistakes to authenticated;
create view public.user_grammar_progress with (security_invoker=true) as
select user_id,version,created_at,updated_at,value->>'id' as question,count(*) as attempts,count(*) filter(where value->>'correct'='true') as correct
from public.user_progress, jsonb_array_elements(payload->'attempts') where value->>'skill'='Ngữ pháp' group by user_id,version,created_at,updated_at,value->>'id';
revoke all on public.user_grammar_progress from public,anon,authenticated;
grant select on public.user_grammar_progress to authenticated;
create view public.user_chapter_progress with (security_invoker=true) as
select user_id,version,created_at,updated_at,l.level,l.chapter,count(*) as lessons,count(*) filter(where (payload->'best'->>l.lesson)::integer>=80) as completed
from public.user_progress, (select distinct level,chapter,lesson from public.bf_catalog where core) l group by user_id,version,created_at,updated_at,l.level,l.chapter;
revoke all on public.user_chapter_progress from public,anon,authenticated;
grant select on public.user_chapter_progress to authenticated;
create view public.user_flashcards with (security_invoker=true) as
select user_id,version,created_at,updated_at,ordinality as position,value as item
from public.user_progress, jsonb_array_elements(payload->'custom') with ordinality;
revoke all on public.user_flashcards from public,anon,authenticated;
grant select on public.user_flashcards to authenticated;
create view public.user_exercise_attempts with (security_invoker=true) as
select user_id,version,created_at,updated_at,ordinality as position,value as item
from public.user_progress, jsonb_array_elements(payload->'attempts') with ordinality;
revoke all on public.user_exercise_attempts from public,anon,authenticated;
grant select on public.user_exercise_attempts to authenticated;
create view public.user_achievements with (security_invoker=true) as
select user_id,version,created_at,updated_at,ordinality as position,value as item
from public.user_progress, jsonb_array_elements(payload->'awards') with ordinality;
revoke all on public.user_achievements from public,anon,authenticated;
grant select on public.user_achievements to authenticated;
create view public.user_bookmarks with (security_invoker=true) as
select user_id,version,created_at,updated_at,ordinality as position,value as item
from public.user_progress, jsonb_array_elements(payload->'stars') with ordinality;
revoke all on public.user_bookmarks from public,anon,authenticated;
grant select on public.user_bookmarks to authenticated;
create view public.user_speaking_results with (security_invoker=true) as
select user_id,version,created_at,updated_at,ordinality as position,value as item
from public.user_progress, jsonb_array_elements(payload->'speech') with ordinality;
revoke all on public.user_speaking_results from public,anon,authenticated;
grant select on public.user_speaking_results to authenticated;

commit;
select count(*) as so_cau_hoi from public.bf_catalog;
