-- 013: 홈의 이번 달 목표 · 이번 주 목표
-- SQL Editor에 통째로 붙여 Run 하세요. 고칠 칸은 없습니다.

begin;

create table if not exists goals (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade default auth.uid(),
  scope         text not null check (scope in ('month', 'week')),
  period_start  date not null,   -- 달: 그달 1일, 주: 그 주 월요일 (Asia/Seoul)
  title         text not null check (char_length(btrim(title)) between 1 and 200),
  done          boolean not null default false,
  created_at    timestamptz not null default now()
);
create index if not exists goals_user_period_idx on goals (user_id, scope, period_start);

alter table goals enable row level security;

drop policy if exists t07_select on goals;
drop policy if exists t07_insert on goals;
drop policy if exists t07_update on goals;
drop policy if exists t07_delete on goals;
create policy t07_select on goals for select to authenticated using (private.is_mine(user_id));
create policy t07_insert on goals for insert to authenticated with check (private.is_mine(user_id));
create policy t07_update on goals for update to authenticated using (private.is_mine(user_id)) with check (private.is_mine(user_id));
create policy t07_delete on goals for delete to authenticated using (private.is_mine(user_id));

revoke all on goals from anon;
grant select, insert, update, delete on goals to authenticated;

commit;
