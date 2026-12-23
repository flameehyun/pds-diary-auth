-- 017: 오늘 가장 중요한 할 일 1개 (날짜마다 하나)와 정한 시각
-- SQL Editor에 통째로 붙여 Run 하세요. 고칠 칸은 없습니다. 기존 기록은 바뀌지 않습니다.

alter table day_entries add column if not exists top_task_id uuid references tasks(id) on delete set null;
alter table day_entries add column if not exists top_set_at timestamptz;

-- 정한 시각은 화면이 보낸 값이 아니라 서버 시각으로 남깁니다.
create or replace function private.stamp_top_task() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.top_set_at := case when new.top_task_id is null then null else now() end;
  elsif new.top_task_id is distinct from old.top_task_id then
    new.top_set_at := case when new.top_task_id is null then null else now() end;
  else
    new.top_set_at := old.top_set_at;
  end if;
  return new;
end $$;

drop trigger if exists day_entries_top_task on day_entries;
create trigger day_entries_top_task before insert or update on day_entries
  for each row execute function private.stamp_top_task();

-- 내 할 일만 고를 수 있습니다.
drop policy if exists t07_insert on day_entries;
drop policy if exists t07_update on day_entries;
create policy t07_insert on day_entries for insert to authenticated
  with check (private.is_mine(user_id) and (top_task_id is null or top_task_id in (select id from tasks)));
create policy t07_update on day_entries for update to authenticated
  using (private.is_mine(user_id))
  with check (private.is_mine(user_id) and (top_task_id is null or top_task_id in (select id from tasks)));

notify pgrst, 'reload schema';
