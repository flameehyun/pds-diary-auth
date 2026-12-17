-- 007: 회원 인증·인가 (T07)
-- Supabase Auth(이메일+비밀번호)로 로그인한 사람만, 자기 줄만 읽고 쓰게 바꿉니다.
--
-- 실행 순서
--   1) 앱(또는 대시보드 Authentication → Users)에서 내 계정을 먼저 가입합니다.
--   2) 이 파일을 고치지 않고 SQL Editor에 통째로 붙여 Run 합니다.
--      T06 기록은 그때 가입돼 있는 유일한 계정(내 계정)으로 옮겨집니다.
--   이 파일을 실행하면 T06 앱(로그인 없음)에서는 더 이상 기록이 보이지 않습니다.

begin;

-- 0. 도우미 함수 --------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- 로그아웃하면 auth.sessions에서 세션 줄이 지워집니다.
-- 접근 토큰(JWT)은 만료(기본 1시간) 전까지 서명상 유효하므로,
-- 토큰 안의 session_id가 아직 살아 있는지 DB에서 한 번 더 확인합니다.
create or replace function private.session_alive()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from auth.sessions s
    where s.id = nullif(auth.jwt() ->> 'session_id', '')::uuid
      and s.user_id = auth.uid()
  );
$$;

-- "이 줄의 주인이 지금 로그인한 사람이고, 그 세션이 살아 있다"
create or replace function private.is_mine(p_user_id uuid)
returns boolean
language sql stable
set search_path = ''
as $$
  select p_user_id is not null
     and p_user_id = (select auth.uid())
     and (select private.session_alive());
$$;

revoke all on function private.session_alive(), private.is_mine(uuid) from public;
grant execute on function private.session_alive(), private.is_mine(uuid) to authenticated;

-- 1. 모든 표에 주인(user_id) 칸 추가 -------------------------------------------
-- 새 줄은 기본값 auth.uid()로 로그인한 사람이 주인이 됩니다.
do $$
declare t text;
begin
  foreach t in array array['plans','plan_revisions','reviews','tasks','task_postpones','executions',
                           'completions','day_entries','keywords','ddays','time_blocks'] loop
    execute format('alter table %I add column if not exists user_id uuid references auth.users(id) on delete cascade default auth.uid()', t);
    execute format('create index if not exists %I on %I (user_id)', t || '_user_id_idx', t);
  end loop;
end $$;

-- 2. T06에서 넣은 기록을 내 계정으로 이관 --------------------------------------
do $$
declare
  v_count integer;
  v_owner uuid;
  t text;
  n integer;
begin
  -- 고칠 칸 없음: 가입된 계정이 딱 하나(= 내 계정)일 때 그 계정으로 옮깁니다.
  select count(*) into v_count from auth.users;
  if v_count = 0 then
    raise exception '아직 가입한 계정이 없어요. 앱의 가입 화면에서 먼저 가입한 뒤 다시 Run 하세요.';
  elsif v_count > 1 then
    raise exception '가입한 계정이 %개예요. 내 계정 하나만 남기고 다시 Run 하세요.', v_count;
  end if;
  select id into v_owner from auth.users;
  foreach t in array array['plans','plan_revisions','reviews','tasks','task_postpones','executions',
                           'completions','day_entries','keywords','ddays','time_blocks'] loop
    execute format('update %I set user_id = $1 where user_id is null', t) using v_owner;
    get diagnostics n = row_count;
    raise notice '% : %줄 이관', t, n;
    execute format('alter table %I alter column user_id set not null', t);
  end loop;
end $$;

-- 하루 기록은 날짜 하나당 한 줄이었으므로, 이제 "사람 + 날짜"당 한 줄로 바꿉니다.
alter table day_entries drop constraint if exists day_entries_pkey;
alter table day_entries add primary key (user_id, entry_date);

-- 3. T06의 "누구나 읽고 쓰기" 정책을 모두 지웁니다 ------------------------------
do $$
declare r record;
begin
  for r in
    select policyname, tablename from pg_policies
    where schemaname = 'public'
      and tablename in ('plans','plan_revisions','reviews','tasks','task_postpones','executions',
                        'completions','day_entries','keywords','ddays','time_blocks')
  loop
    execute format('drop policy %I on %I', r.policyname, r.tablename);
  end loop;
end $$;

-- 4. 로그인 안 한 요청(anon)은 표·뷰·함수에 아예 손대지 못하게 합니다 -------------
revoke all on plans, plan_revisions, reviews, tasks, task_postpones, executions,
  completions, day_entries, keywords, ddays, time_blocks, task_status from anon;
revoke execute on function review_summary(uuid), create_plan(text, date, date, text, text, integer),
  revise_plan(uuid, text, date, date, text, text, integer, text, uuid), save_review(uuid, date, text, text, integer, text),
  complete_task(uuid, text), cancel_completion(uuid), postpone_task(uuid, date) from public, anon;

-- 5. 주인만 정책 (T07) -------------------------------------------------------
-- 자식 표(할 일·실행 기록 등)는 "내 줄"이면서 "부모도 내 것"이어야 넣을 수 있어,
-- 남의 계획 ID를 알아내도 그 아래에 할 일을 끼워 넣을 수 없습니다.
-- (plans / tasks 를 읽는 하위 질의에도 같은 RLS가 걸리므로 내 것만 보입니다.)

-- 계획
create policy t07_select on plans for select to authenticated using (private.is_mine(user_id));
create policy t07_insert on plans for insert to authenticated with check (private.is_mine(user_id));
create policy t07_update on plans for update to authenticated using (private.is_mine(user_id)) with check (private.is_mine(user_id));

-- 계획 수정 이력 (추가만)
create policy t07_select on plan_revisions for select to authenticated using (private.is_mine(user_id));
create policy t07_insert on plan_revisions for insert to authenticated
  with check (private.is_mine(user_id) and plan_id in (select id from plans));

-- 회고
create policy t07_select on reviews for select to authenticated using (private.is_mine(user_id));
create policy t07_insert on reviews for insert to authenticated
  with check (private.is_mine(user_id) and plan_id in (select id from plans));
create policy t07_update on reviews for update to authenticated
  using (private.is_mine(user_id)) with check (private.is_mine(user_id) and plan_id in (select id from plans));

-- 할 일 (삭제는 deleted_at 표시 = update)
create policy t07_select on tasks for select to authenticated using (private.is_mine(user_id));
create policy t07_insert on tasks for insert to authenticated
  with check (private.is_mine(user_id) and plan_id in (select id from plans));
create policy t07_update on tasks for update to authenticated
  using (private.is_mine(user_id)) with check (private.is_mine(user_id) and plan_id in (select id from plans));

-- 미룬 기록 · 실행 기록 (추가만)
create policy t07_select on task_postpones for select to authenticated using (private.is_mine(user_id));
create policy t07_insert on task_postpones for insert to authenticated
  with check (private.is_mine(user_id) and task_id in (select id from tasks));
create policy t07_select on executions for select to authenticated using (private.is_mine(user_id));
create policy t07_insert on executions for insert to authenticated
  with check (private.is_mine(user_id) and task_id in (select id from tasks));

-- 완료 기록 (취소는 canceled_at 표시 = update)
create policy t07_select on completions for select to authenticated using (private.is_mine(user_id));
create policy t07_insert on completions for insert to authenticated
  with check (private.is_mine(user_id) and task_id in (select id from tasks));
create policy t07_update on completions for update to authenticated
  using (private.is_mine(user_id)) with check (private.is_mine(user_id));

-- 하루 기록 · 키워드 · D-day
create policy t07_select on day_entries for select to authenticated using (private.is_mine(user_id));
create policy t07_insert on day_entries for insert to authenticated with check (private.is_mine(user_id));
create policy t07_update on day_entries for update to authenticated using (private.is_mine(user_id)) with check (private.is_mine(user_id));

create policy t07_select on keywords for select to authenticated using (private.is_mine(user_id));
create policy t07_insert on keywords for insert to authenticated with check (private.is_mine(user_id));
create policy t07_delete on keywords for delete to authenticated using (private.is_mine(user_id));

create policy t07_select on ddays for select to authenticated using (private.is_mine(user_id));
create policy t07_insert on ddays for insert to authenticated with check (private.is_mine(user_id));
create policy t07_update on ddays for update to authenticated using (private.is_mine(user_id)) with check (private.is_mine(user_id));
create policy t07_delete on ddays for delete to authenticated using (private.is_mine(user_id));

-- 타임테이블 (계획·할 일 연결은 비어 있어도 됨)
create policy t07_select on time_blocks for select to authenticated using (private.is_mine(user_id));
create policy t07_insert on time_blocks for insert to authenticated
  with check (private.is_mine(user_id)
              and (plan_id is null or plan_id in (select id from plans))
              and (task_id is null or task_id in (select id from tasks)));
create policy t07_delete on time_blocks for delete to authenticated using (private.is_mine(user_id));

-- 6. 할 일 한 건 읽기·고치기·지우기 ------------------------------------------
-- RLS만으로는 남의 줄을 요청해도 "200 + 빈 결과"가 돌아옵니다.
-- 이 함수들은 RLS를 그대로 거친 뒤(security invoker) 내 것이 아니면 PGRST 오류(status 404)를 던져
-- PostgREST가 404 Not Found로 보냅니다. (남의 자료는 "없는 것"으로 감춤)
create or replace function task_get(p_task_id uuid)
returns task_status
language plpgsql stable security invoker
set search_path = public
as $$
declare r task_status;
begin
  select * into r from task_status where id = p_task_id and deleted_at is null;
  if not found then
    raise sqlstate 'PGRST' using message = '{"code":"not_found","message":"할 일을 찾을 수 없어요"}', detail = '{"status":404,"headers":{}}';
  end if;
  return r;
end $$;

create or replace function task_update(p_task_id uuid, p_comment text)
returns uuid
language plpgsql security invoker
set search_path = public
as $$
declare v_id uuid;
begin
  update tasks set comment = btrim(coalesce(p_comment, '')), updated_at = now()
  where id = p_task_id and deleted_at is null
  returning id into v_id;
  if v_id is null then
    raise sqlstate 'PGRST' using message = '{"code":"not_found","message":"할 일을 찾을 수 없어요"}', detail = '{"status":404,"headers":{}}';
  end if;
  return v_id;
end $$;

create or replace function task_delete(p_task_id uuid)
returns uuid
language plpgsql security invoker
set search_path = public
as $$
declare v_id uuid;
begin
  update tasks set deleted_at = now(), updated_at = now()
  where id = p_task_id and deleted_at is null
  returning id into v_id;
  if v_id is null then
    raise sqlstate 'PGRST' using message = '{"code":"not_found","message":"할 일을 찾을 수 없어요"}', detail = '{"status":404,"headers":{}}';
  end if;
  return v_id;
end $$;

-- 7. 내 계정 지우기 -----------------------------------------------------------
-- auth.users 줄을 지우면 모든 표의 user_id 외래키(on delete cascade)로 내 자료가 함께 지워집니다.
create or replace function delete_my_account()
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not private.session_alive() then
    raise exception using errcode = '42501', message = '로그인이 필요해요';
  end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on function task_get(uuid), task_update(uuid, text), task_delete(uuid), delete_my_account() from public, anon;
grant execute on function review_summary(uuid), create_plan(text, date, date, text, text, integer),
  revise_plan(uuid, text, date, date, text, text, integer, text, uuid), save_review(uuid, date, text, text, integer, text),
  complete_task(uuid, text), cancel_completion(uuid), postpone_task(uuid, date),
  task_get(uuid), task_update(uuid, text), task_delete(uuid), delete_my_account() to authenticated;

commit;

notify pgrst, 'reload schema';
