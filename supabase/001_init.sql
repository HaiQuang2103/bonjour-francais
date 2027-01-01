create table public.learner_snapshots (
 owner uuid primary key references auth.users(id) on delete cascade,
 revision integer not null check (revision>0),
 profile jsonb not null check (jsonb_typeof(profile)='object')
);
alter table public.learner_snapshots enable row level security;
revoke all on public.learner_snapshots from anon;
grant select, insert, update on public.learner_snapshots to authenticated;
create policy own_data on public.learner_snapshots for all to authenticated
using ((select auth.uid()) = owner) with check ((select auth.uid()) = owner);

