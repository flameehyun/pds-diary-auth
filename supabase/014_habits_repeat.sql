-- 014: 습관 트래커 · 반복 할 일
-- SQL Editor에 통째로 붙여 Run 하세요. 고칠 칸은 없습니다.

begin;

-- 1. 습관: 매일 체크할 것 (물 마시기, 운동, 독서 …) --------------------------
create table if not exists habits (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title        text not null check (char_length(btrim(title)) between 1 and 40),
  color        text not null default 'mint' check (color in ('mint', 'pink', 'sky', 'lemon', 'lilac', 'peach')),
  archived_at  timestamptz,
  created_at   timestamptz not null default now()
);

-- 습관 체크: 하루에 한 번 (서울 날짜)
create table if not exists habit_checks (
  habit_id    uuid not null references habits(id) on delete cascade,
  check_date  date not null,
  user_id     uuid not null references auth.users(id) on delete cascade default auth.uid(),
  created_at  timestamptz not null default now(),
  primary key (habit_id, check_date)
);
create index if not exists habit_checks_user_date_idx on habit_checks (user_id, check_date);

-- 2. 반복 할 일 규칙: 고른 요일마다 할 일을 만듭니다 -------------------------
create table if not exists task_rules (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references auth.users(id) on delete cascade default auth.uid(),
  plan_id            uuid not null references plans(id) on delete cascade,
  title              text not null check (char_length(btrim(title)) between 1 and 200),
  weekdays           smallint[] not null check (array_length(weekdays, 1) between 1 and 7), -- 0=일 … 6=토
  priority           text not null default '보통' check (priority in ('높음', '보통', '낮음')),
  estimated_minutes  integer not null default 30 check (estimated_minutes > 0),
  start_date         date not null default (now() at time zone 'Asia/Seoul')::date,
  created_at         timestamptz not null default now()
);
-- 어떤 규칙에서 만든 할 일인지 (같은 날 두 번 만들지 않도록)
alter table tasks add column if not exists rule_id uuid references task_rules(id) on delete set null;
create unique index if not exists tasks_rule_day_uq on tasks (rule_id, due_date) where rule_id is not null;

-- 주인만 (세 표 모두 같은 규칙)
do $$
declare t text;
begin
  foreach t in array array['habits', 'habit_checks', 'task_rules'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists t07_select on %I', t);
    execute format('drop policy if exists t07_insert on %I', t);
    execute format('drop policy if exists t07_update on %I', t);
    execute format('drop policy if exists t07_delete on %I', t);
    execute format('create policy t07_select on %I for select to authenticated using (private.is_mine(user_id))', t);
    execute format('create policy t07_insert on %I for insert to authenticated with check (private.is_mine(user_id))', t);
    execute format('create policy t07_update on %I for update to authenticated using (private.is_mine(user_id)) with check (private.is_mine(user_id))', t);
    execute format('create policy t07_delete on %I for delete to authenticated using (private.is_mine(user_id))', t);
    execute format('revoke all on %I from anon', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
  end loop;
end $$;

commit;
