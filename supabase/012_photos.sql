-- 012: 하루 사진(기록 썸네일). Supabase SQL Editor에서 한 번 실행합니다.
-- 사진은 비공개 버킷 day-photos 에 "내 uid/날짜.jpg" 로 저장하고,
-- 폴더 첫 칸이 내 uid인 파일만 읽기·쓰기·지우기 할 수 있게 막습니다.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('day-photos', 'day-photos', false, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "day_photos_select_own" on storage.objects;
drop policy if exists "day_photos_insert_own" on storage.objects;
drop policy if exists "day_photos_update_own" on storage.objects;
drop policy if exists "day_photos_delete_own" on storage.objects;

create policy "day_photos_select_own" on storage.objects for select to authenticated
  using (bucket_id = 'day-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "day_photos_insert_own" on storage.objects for insert to authenticated
  with check (bucket_id = 'day-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "day_photos_update_own" on storage.objects for update to authenticated
  using (bucket_id = 'day-photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'day-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "day_photos_delete_own" on storage.objects for delete to authenticated
  using (bucket_id = 'day-photos' and (storage.foldername(name))[1] = auth.uid()::text);
