-- 016: 분야 삭제. 내 분야 하나와 거기 딸린 할 일·실행·완료·미루기·회고·계획 변경·반복·시간표를 한 번에 지웁니다.
-- SQL Editor에 통째로 붙여 Run 하세요. 고칠 칸은 없습니다. 되돌릴 수 없으니 화면에서 한 번 더 물어봐요.

create or replace function delete_plan(p_plan_id uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not private.session_alive() then
    raise exception using errcode = '42501', message = '로그인이 필요해요';
  end if;
  if not exists (select 1 from public.plans where id = p_plan_id and user_id = auth.uid()) then
    raise exception '분야를 찾을 수 없어요';
  end if;

  delete from public.time_blocks
   where plan_id = p_plan_id or task_id in (select id from public.tasks where plan_id = p_plan_id);
  delete from public.completions where task_id in (select id from public.tasks where plan_id = p_plan_id);
  delete from public.executions where task_id in (select id from public.tasks where plan_id = p_plan_id);
  delete from public.task_postpones where task_id in (select id from public.tasks where plan_id = p_plan_id);
  delete from public.tasks where plan_id = p_plan_id;
  delete from public.task_rules where plan_id = p_plan_id;
  delete from public.plan_revisions where plan_id = p_plan_id;
  delete from public.reviews where plan_id = p_plan_id;
  delete from public.plans where id = p_plan_id;
end $$;

revoke execute on function delete_plan(uuid) from public, anon;
grant execute on function delete_plan(uuid) to authenticated;
