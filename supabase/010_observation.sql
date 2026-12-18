-- 010: 5일 관찰 설정 · 계획 규칙 변경 기록 · 분야 보관 (T07)
-- SQL Editor에 통째로 붙여 Run 하세요. 고칠 칸은 없습니다.

begin;

-- 1. 관찰 설정: 계정당 한 줄. 1일차 전에 한 번 정하고, 지표·단위·계산 규칙은 바꾸지 않습니다.
create table if not exists observations (
  user_id      uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  question     text not null check (char_length(btrim(question)) between 1 and 300),
  metric       text not null check (metric in ('exec_minutes', 'done_tasks')),
  rule_before  text not null check (char_length(btrim(rule_before)) between 1 and 300),
  start_date   date not null,
  created_at   timestamptz not null default now()
);

-- 2. 계획 규칙 변경 기록: 추가만 합니다(고치거나 지우지 않음).
create table if not exists rule_changes (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade default auth.uid(),
  rule_before  text not null check (char_length(btrim(rule_before)) between 1 and 300),
  rule_after   text not null check (char_length(btrim(rule_after)) between 1 and 300),
  reason       text not null check (char_length(btrim(reason)) between 1 and 500),
  changed_at   timestamptz not null default now()
);
create index if not exists rule_changes_user_id_idx on rule_changes (user_id);

-- 3. 분야(계획) 보관: 지우지 않고 목록에서만 숨깁니다.
alter table plans add column if not exists archived_at timestamptz;

alter table observations enable row level security;
alter table rule_changes enable row level security;

create policy t07_select on observations for select to authenticated using (private.is_mine(user_id));
create policy t07_insert on observations for insert to authenticated with check (private.is_mine(user_id));
create policy t07_update on observations for update to authenticated using (private.is_mine(user_id)) with check (private.is_mine(user_id));
create policy t07_select on rule_changes for select to authenticated using (private.is_mine(user_id));
create policy t07_insert on rule_changes for insert to authenticated with check (private.is_mine(user_id));

revoke all on observations, rule_changes from anon;
grant select, insert, update on observations to authenticated;
grant select, insert on rule_changes to authenticated;

commit;

notify pgrst, 'reload schema';
