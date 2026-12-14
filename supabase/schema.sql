-- 장미의 헬스가이드 — Supabase 스키마
-- Supabase 대시보드의 SQL Editor에서 한 번에 실행한다.

-- =========================================================
-- health_records: 사용자가 입력한 신체정보 기록
-- =========================================================

-- 신체정보 입력값을 저장한다. 범위 검증은 API에서도 하지만, DB에도 check로 한 번 더 막아 잘못된 값이 쌓이지 않게 한다.
create table public.health_records (
  -- 추측하기 어려운 uuid를 기본키로 써서 다른 사람 기록 id를 짐작할 수 없게 한다.
  id uuid primary key default gen_random_uuid(),
  -- 기본값 auth.uid()로 로그인한 본인 id가 자동으로 들어가게 하고, 탈퇴 시 기록도 함께 지운다.
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- 키(cm): 허용 범위 100~250
  height_cm numeric(5, 1) not null check (height_cm between 100 and 250),
  -- 몸무게(kg): 허용 범위 20~300
  weight_kg numeric(5, 1) not null check (weight_kg between 20 and 300),
  -- 나이(세): 허용 범위 10~100
  age integer not null check (age between 10 and 100),
  -- 성별: 정해진 값만 허용한다.
  sex text not null check (sex in ('female', 'male')),
  -- 활동량: API(lib/health/validate.js)와 같은 4단계만 허용한다.
  activity text not null
    constraint health_records_activity_check
    check (activity in ('sedentary', 'light', 'moderate', 'active')),
  -- 마지막 생리 시작일(선택): 미래 날짜는 받지 않는다.
  -- DB 기본 시간대(UTC)의 current_date를 쓰면 한국 시간 0~9시에 "오늘"이 하루 어긋나므로,
  -- API(lib/health/validate.js)와 같은 한국 시간 기준 오늘과 비교한다.
  last_period_start date
    constraint health_records_last_period_start_check
    check (last_period_start <= (now() at time zone 'Asia/Seoul')::date),
  -- 평균 주기(일, 선택): API(lib/health/validate.js)와 같은 20~45일만 허용한다.
  cycle_length integer
    constraint health_records_cycle_length_check
    check (cycle_length between 20 and 45),
  -- 생성 시각: 기록을 시간순으로 보여 주기 위해 남긴다.
  created_at timestamptz not null default now()
);

-- 본인 기록을 최신순으로 조회하는 쿼리가 많으므로 인덱스를 둔다. RLS 조건(user_id) 검사도 빨라진다.
create index health_records_user_id_created_at_idx
  on public.health_records (user_id, created_at desc);

-- =========================================================
-- guides: 기록과 목표를 바탕으로 생성한 가이드
-- =========================================================

-- 계산 결과와 생성된 가이드를 저장한다. 원본 기록이 지워지면 가이드도 의미가 없으므로 함께 지운다.
create table public.guides (
  -- 추측하기 어려운 uuid를 기본키로 쓴다.
  id uuid primary key default gen_random_uuid(),
  -- 어떤 신체정보 기록으로 만든 가이드인지 연결한다. 기록 삭제 시 가이드도 삭제(on delete cascade).
  record_id uuid not null references public.health_records (id) on delete cascade,
  -- 기본값 auth.uid()로 본인 id가 자동으로 들어가게 한다. RLS 정책의 기준 컬럼이다.
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- 사용자가 고른 목표(예: 감량, 유지, 증량)
  goal text not null,
  -- 저장 시점의 계산 결과를 그대로 남겨, 나중에 공식이 바뀌어도 당시 결과를 볼 수 있게 한다.
  bmi numeric(4, 1) not null,
  bmr integer not null,
  calories integer not null,
  -- 추정한 생리 주기 단계(선택): 여성이 시작일을 입력했을 때만 값이 있다.
  cycle_phase text,
  -- 가이드 본문: 항목 구성이 바뀔 수 있어 jsonb로 유연하게 저장한다.
  content jsonb not null,
  -- 생성 시각
  created_at timestamptz not null default now()
);

-- 본인 가이드 최신순 조회와 RLS 조건 검사를 빠르게 한다.
create index guides_user_id_created_at_idx
  on public.guides (user_id, created_at desc);

-- 외래키 컬럼에는 인덱스가 자동으로 생기지 않으므로, 기록별 가이드 조회와 cascade 삭제를 위해 만든다.
create index guides_record_id_idx
  on public.guides (record_id);

-- =========================================================
-- 테이블 권한 (GRANT)
-- =========================================================

-- 테이블 권한이 없으면 RLS를 보기도 전에 "permission denied for table" 오류가 난다.
-- 최근 Supabase 프로젝트는 SQL로 만든 테이블에 권한을 자동으로 주지 않을 수 있으므로 명시한다.
-- 로그인한 사용자(authenticated)에게만 주고, 어떤 행에 접근할지는 아래 RLS 정책이 본인 것으로 제한한다.
-- 비로그인(anon)에게는 권한을 주지 않는다.
grant select, insert, update, delete on public.health_records to authenticated;
grant select, insert, update, delete on public.guides to authenticated;

-- Supabase 기본 설정에 따라 anon에게 권한이 자동으로 붙을 수 있으므로 명시적으로 회수한다.
-- (RLS 정책이 authenticated 전용이라 행이 보이진 않지만, 권한 자체를 없애 이중으로 막는다)
revoke all on public.health_records from anon;
revoke all on public.guides from anon;

-- =========================================================
-- RLS (Row Level Security)
-- =========================================================

-- RLS를 켜면 정책으로 허용한 행만 접근할 수 있다. 켜지 않으면 publishable 키로 모든 행이 노출된다.
alter table public.health_records enable row level security;
alter table public.guides enable row level security;

-- 정책 조건에 auth.uid()를 (select ...)로 감싸면 행마다가 아니라 쿼리당 한 번만 평가되어 빠르다.
-- 로그인한 사용자(authenticated)에게만 정책을 적용해, 비로그인(anon) 요청은 아무 행에도 접근하지 못하게 한다.

-- ---------- health_records 정책 ----------

-- 본인 기록만 조회할 수 있다.
create policy "본인 기록 조회"
  on public.health_records for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- 본인 id로만 기록을 추가할 수 있다. 다른 사람 user_id로 넣는 것을 막는다.
create policy "본인 기록 추가"
  on public.health_records for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- 본인 기록만 수정할 수 있고, 수정 후에도 user_id를 남의 것으로 바꿀 수 없다.
create policy "본인 기록 수정"
  on public.health_records for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 본인 기록만 삭제할 수 있다.
create policy "본인 기록 삭제"
  on public.health_records for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ---------- guides 정책 ----------

-- 본인 가이드만 조회할 수 있다.
create policy "본인 가이드 조회"
  on public.guides for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- 본인 id로만 가이드를 추가할 수 있다.
-- record_id가 본인 기록인지도 확인해, 남의 기록에 가이드를 붙이지 못하게 한다.
create policy "본인 가이드 추가"
  on public.guides for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.health_records r
      where r.id = record_id and r.user_id = (select auth.uid())
    )
  );

-- 본인 가이드만 수정할 수 있고, user_id나 record_id를 남의 것으로 바꿀 수 없다.
create policy "본인 가이드 수정"
  on public.guides for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.health_records r
      where r.id = record_id and r.user_id = (select auth.uid())
    )
  );

-- 본인 가이드만 삭제할 수 있다.
create policy "본인 가이드 삭제"
  on public.guides for delete
  to authenticated
  using ((select auth.uid()) = user_id);
