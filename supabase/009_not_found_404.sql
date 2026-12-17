-- 009: 남의 할 일 한 건 요청을 404로 거절 (T07)
-- 007의 task_get / task_update / task_delete가 500으로 응답해서, 상태 코드를 404로 직접 지정합니다.
-- SQL Editor에 통째로 붙여 Run 하세요. 고칠 칸은 없습니다.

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

notify pgrst, 'reload schema';
