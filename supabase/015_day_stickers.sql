-- 015: 오늘 페이지에 붙인 스티커 (날짜마다 최대 40개)
-- SQL Editor에 통째로 붙여 Run 하세요. 고칠 칸은 없습니다.
-- 한 칸: {"k": 스티커 이름, "x": 가로 위치(%), "y": 세로 위치(px), "r": 기울기(도), "s": 크기(px)}

alter table day_entries add column if not exists stickers jsonb not null default '[]'::jsonb;

alter table day_entries drop constraint if exists day_entries_stickers_check;
alter table day_entries add constraint day_entries_stickers_check
  check (jsonb_typeof(stickers) = 'array' and jsonb_array_length(stickers) <= 40);
