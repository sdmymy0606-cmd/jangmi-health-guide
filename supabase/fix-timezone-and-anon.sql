-- 생리 시작일 "미래 날짜 불가" 제약을 한국 시간 기준으로 바꾸고, anon 역할의 테이블 권한을 회수한다.
-- 이전 schema.sql을 이미 실행한 DB에 한 번만 실행한다. (새 DB는 지금의 schema.sql만 실행하면 된다)
-- fix-constraints.sql, fix-grants.sql 을 실행한 뒤에 실행해도, 실행하지 않았어도 상관없다.

-- [실행 전 확인] 새 제약에 맞지 않는 행이 있으면 add constraint가 실패한다. 0건인지 먼저 확인한다.
-- select id, last_period_start
--   from public.health_records
--  where last_period_start > (now() at time zone 'Asia/Seoul')::date;

-- 중간에 실패하면 제약이 지워진 채로 남지 않도록 하나의 트랜잭션으로 묶는다.
begin;

-- ---------------------------------------------------------
-- 1. 생리 시작일 제약: UTC 기준 → 한국 시간 기준
-- ---------------------------------------------------------

-- 기존 제약을 지운다. 이전 schema.sql에서 이름 없이 만들었으므로 Postgres가 자동으로 붙인 이름이다.
-- 문제: current_date는 DB 시간대(기본 UTC) 기준이라, 한국 시간 0~9시에는 "오늘" 날짜가 미래로 판정되어
--       API 검증은 통과했는데 DB에서 막혀 500 오류가 났다.
alter table public.health_records
  drop constraint if exists health_records_last_period_start_check;

-- API(lib/health/validate.js의 todayInSeoul)와 같은 한국 시간 기준 오늘과 비교하는 제약을 다시 만든다.
alter table public.health_records
  add constraint health_records_last_period_start_check
  check (last_period_start <= (now() at time zone 'Asia/Seoul')::date);

-- ---------------------------------------------------------
-- 2. anon(비로그인) 권한 회수
-- ---------------------------------------------------------

-- Supabase 기본 설정에 따라 anon에게 권한이 붙어 있을 수 있다.
-- RLS 정책이 authenticated 전용이라 행이 보이지는 않지만, 권한 자체를 없애 이중으로 막는다.
-- 권한이 원래 없었다면 아무 일도 일어나지 않는다.
revoke all on public.health_records from anon;
revoke all on public.guides from anon;

commit;

-- [실행 후 확인 1] 제약 정의에 'Asia/Seoul'이 보이면 된다.
-- select conname, pg_get_constraintdef(oid)
--   from pg_constraint
--  where conname = 'health_records_last_period_start_check';

-- [실행 후 확인 2] anon 행이 하나도 나오지 않으면 된다.
-- select table_name, grantee, privilege_type
--   from information_schema.role_table_grants
--  where table_schema = 'public'
--    and table_name in ('health_records', 'guides')
--    and grantee = 'anon';
