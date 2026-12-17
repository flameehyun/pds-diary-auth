-- 008: 로그아웃·비밀번호 변경 뒤 이전 토큰을 401로 거절 (T07)
-- 007만으로는 끊긴 세션의 토큰이 "200 + 빈 결과"를 받습니다(RLS가 줄을 감출 뿐).
-- PostgREST의 db_pre_request로 모든 REST·RPC 요청 앞에서 세션이 살아 있는지 확인하고,
-- 끊긴 세션이면 요청 전체를 401로 거절합니다.
-- SQL Editor에 통째로 붙여 Run 하세요. 고칠 칸은 없습니다.

create or replace function private.check_session()
returns void
language plpgsql stable
set search_path = ''
as $$
begin
  if coalesce(auth.jwt() ->> 'role', 'anon') = 'authenticated' and not private.session_alive() then
    raise sqlstate 'PGRST' using
      message = json_build_object(
        'code', 'session_revoked',
        'message', '로그아웃했거나 끊긴 세션이에요. 다시 로그인하세요.')::text,
      detail = json_build_object('status', 401, 'headers', json_build_object())::text;
  end if;
end $$;

grant usage on schema private to anon;
revoke all on function private.check_session() from public;
grant execute on function private.check_session() to anon, authenticated;
grant execute on function private.session_alive() to anon;

alter role authenticator set pgrst.db_pre_request = 'private.check_session';
notify pgrst, 'reload config';
notify pgrst, 'reload schema';
