-- Read models, sharing the same version and caller's RLS. No second writable copy.
begin;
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
