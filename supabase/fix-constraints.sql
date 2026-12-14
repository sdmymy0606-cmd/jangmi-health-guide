-- health_records 제약을 API 검증 규칙과 똑같이 맞춘다.
-- 이전 schema.sql(활동량 5단계, 평균 주기 15~60일)을 이미 실행한 DB에 한 번만 실행한다.
-- 새로 만드는 DB는 지금의 schema.sql만 실행하면 되고, 이 파일은 필요 없다.

-- [실행 전 확인] 새 규칙에 맞지 않는 기존 행이 있으면 아래 add constraint가 실패한다.
-- 먼저 이 조회로 0건인지 확인하고, 있으면 해당 행을 고치거나 지운 뒤 실행한다.
-- select id, activity, cycle_length
--   from public.health_records
--  where activity not in ('sedentary', 'light', 'moderate', 'active')
--     or cycle_length not between 20 and 45;

-- 중간에 실패하면 제약이 지워진 채로 남지 않도록 하나의 트랜잭션으로 묶는다.
begin;

-- 기존 활동량 제약(very_active 포함)을 지운다. 이름은 Postgres가 자동으로 붙인 이름이다.
alter table public.health_records
  drop constraint if exists health_records_activity_check;

-- API와 같은 4단계만 허용하는 제약을 다시 만든다.
alter table public.health_records
  add constraint health_records_activity_check
  check (activity in ('sedentary', 'light', 'moderate', 'active'));

-- 기존 평균 주기 제약(15~60일)을 지운다.
alter table public.health_records
  drop constraint if exists health_records_cycle_length_check;

-- API와 같은 20~45일만 허용하는 제약을 다시 만든다. (값이 없는 null은 계속 허용된다)
alter table public.health_records
  add constraint health_records_cycle_length_check
  check (cycle_length between 20 and 45);

commit;
