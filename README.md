# 장미의 헬스가이드

키·몸무게·나이·성별·활동량을 입력하면 BMI, 기초대사량, 하루 권장 칼로리를 계산하고, 계산 결과를 보고 **목표를 직접 고르면** 그 목표에 맞는 식사·운동·생활습관 가이드를 만들어 주는 웹앱입니다. 여성은 마지막 생리 시작일과 평균 주기를 선택 입력하면 현재 주기 단계(추정)가 가이드에 참고로 반영됩니다.

교육대학원 「AI 융합(바이브 코딩)」 기말 프로젝트로 만들었습니다.

- **배포 주소**: https://jangmi-health-guide.vercel.app
- **GitHub**: https://github.com/sdmymy0606-cmd/jangmi-health-guide
- **AI 활용 기록**: [docs/AI-USAGE.md](docs/AI-USAGE.md)

> 이 앱의 결과는 의학적 진단을 대신하지 않습니다. 생리 주기 단계는 추정치이며, 피임이나 임신 판단에 사용할 수 없습니다.

## 주요 기능

1. 이메일 회원가입·로그인 (Supabase Auth)
2. 신체정보 입력 → BMI(대한비만학회 기준), 기초대사량(Mifflin-St Jeor), 하루 권장 칼로리 계산
3. 계산 후 **목표 후보를 보여 주고 사용자가 선택** (천천히 체중 감량 / 체중 유지 / 건강하게 체중 늘리기 / 근력·체력 키우기 / 컨디션 관리)
4. 목표별 식사·운동·생활습관 가이드, 생리 주기 단계 팁(선택)
5. 기록 저장, **내 기록** 목록·상세 보기·삭제 (본인 기록만 접근 가능)

안전 규칙: 저체중이면 감량 목표를 제시하지 않고, 감량 권장 칼로리는 최저선(여성 1,200 / 남성 1,500kcal) 아래로 내려가지 않으며, 만 19세 미만에는 성인 BMI 분류를 적용하지 않습니다.

## 기술 스택

| 영역 | 사용 기술 |
|---|---|
| 프런트엔드 | Next.js 16 (App Router), React, Tailwind CSS, JavaScript |
| 백엔드 | Next.js Route Handlers (`app/api/*`) — 입력 검증·계산은 서버에서만 수행 |
| 데이터베이스·인증 | Supabase (PostgreSQL + Auth + Row Level Security) |
| 배포 | Vercel (GitHub 연동 자동 배포) |
| 테스트 | Node 내장 테스트 러너 (`node:test`) |

## 폴더 구조

```
app/
  login/            로그인·회원가입 화면
  page.js           새 기록(입력 → 결과 → 목표 선택 → 가이드)
  records/          내 기록 목록(상세는 같은 화면에서 표시)
  api/calc/         POST  계산(저장하지 않음)
  api/records/      POST·GET  기록 저장·조회
  api/records/[id]/ PATCH·DELETE  목표 변경·삭제
components/         화면 컴포넌트
  health/           입력·결과·가이드 화면
  records/          내 기록 목록·상세 화면
lib/api/            helpers.js (API 공통 도우미: 로그인 확인·오류 응답 등)
lib/health/         검증(validate.js)·계산(calc.js)·테스트(calc.test.js)
lib/supabase/       Supabase 클라이언트(브라우저용·서버용)
supabase/           schema.sql 및 보완 SQL
scripts/            check-secrets.mjs (비밀값 검사 훅)
.claude/            health-reviewer 서브에이전트, 훅 설정
CLAUDE.md           Claude Code 프로젝트 규칙
```

## 로컬에서 실행하기

1. Node.js 20.9 이상, Git 설치
2. 저장소 받기

   ```bash
   git clone https://github.com/sdmymy0606-cmd/jangmi-health-guide.git
   cd jangmi-health-guide
   npm install
   ```

3. Supabase 프로젝트를 만들고 SQL Editor에서 `supabase/schema.sql`을 실행합니다. (이미 만들어 둔 DB를 고칠 때만 `supabase/fix-*.sql`을 필요한 것부터 실행)
4. `.env.local.example`을 복사해 `.env.local`을 만들고 값을 채웁니다.

   ```
   NEXT_PUBLIC_SUPABASE_URL=프로젝트 URL
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=publishable(공개용) 키
   ```

   **secret / service_role 키는 사용하지 않으며, `.env.local`은 GitHub에 올리지 않습니다.**

5. 실행

   ```bash
   npm run dev      # http://localhost:3000
   npm test         # 계산 로직 테스트
   npm run lint
   npm run build
   ```

## 보안

- 모든 API는 로그인하지 않으면 401을 반환합니다.
- 테이블에 Row Level Security를 켜고 `auth.uid() = user_id` 정책으로 본인 기록만 읽고 쓸 수 있게 했습니다. `anon` 역할의 권한은 회수했습니다.
- 저장소에는 키·비밀번호가 없습니다. 배포 환경의 값은 Vercel 환경변수에 넣었습니다.

## 한계와 앞으로 개선할 점

- 삼성헬스 연동: 웹/클라우드용 API가 없고(안드로이드 SDK 전용) 파트너 승인이 필요해 이번에는 하지 못했습니다. 연동 대신 직접 입력 방식을 택했습니다.
- 내 기록 목록에서 기록마다 `/api/calc`를 호출하고 있어 기록이 많아지면 비효율적입니다. 목록 API가 분류·목표 목록을 함께 돌려주도록 바꿀 예정입니다.
- 로그인 세션 자동 갱신(proxy) 처리가 빠져 있습니다.
- 가이드 문구는 규칙 기반으로 만든 일반 정보이며 개인 맞춤 의료 상담이 아닙니다.
