-- 011: 하루 회고 틀 · 오늘 들은 음악 (T07 다이어리 보강)
-- SQL Editor에 통째로 붙여 Run 하세요. 고칠 칸은 없습니다.
-- day_entries의 기존 주인만 정책(007)이 그대로 적용됩니다.

alter table day_entries add column if not exists one_line text not null default ''
  check (char_length(one_line) <= 200);
alter table day_entries add column if not exists good text not null default ''
  check (char_length(good) <= 1000);
alter table day_entries add column if not exists regret text not null default ''
  check (char_length(regret) <= 1000);
alter table day_entries add column if not exists tomorrow text not null default ''
  check (char_length(tomorrow) <= 1000);
alter table day_entries add column if not exists music text not null default ''
  check (char_length(music) <= 200);

notify pgrst, 'reload schema';
