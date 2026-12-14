-- 로그인한 사용자에게 테이블 권한을 준다.
-- 증상: 기록 저장 시 "permission denied for table health_records" (Postgres 오류 코드 42501)
-- 원인: 테이블 권한(GRANT)이 없어 RLS 정책을 확인하기도 전에 막혔다.
-- 이전 schema.sql을 이미 실행한 DB에 한 번만 실행한다. 여러 번 실행해도 결과는 같다.
-- 새로 만드는 DB는 지금의 schema.sql에 같은 grant 문이 들어 있으므로 이 파일은 필요 없다.

-- 로그인한 사용자(authenticated)에게만 권한을 준다. 비로그인(anon)에게는 주지 않는다.
-- 어떤 행에 접근할 수 있는지는 기존 RLS 정책((select auth.uid()) = user_id)이 계속 본인 것으로 제한한다.
grant select, insert, update, delete on public.health_records to authenticated;
grant select, insert, update, delete on public.guides to authenticated;

-- [실행 후 확인] authenticated 행에 SELECT, INSERT, UPDATE, DELETE 네 개가 보이면 된다.
-- select table_name, grantee, privilege_type
--   from information_schema.role_table_grants
--  where table_schema = 'public'
--    and table_name in ('health_records', 'guides')
--    and grantee in ('authenticated', 'anon')
--  order by table_name, grantee, privilege_type;
