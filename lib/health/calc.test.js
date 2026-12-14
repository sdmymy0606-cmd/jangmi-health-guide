// node --test 로 실행한다. 테스트 데이터는 모두 가짜 값이다.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  buildGuide,
  buildResult,
  calcBmi,
  calcBmr,
  calcLoseCalories,
  calcTdee,
  classifyBmi,
  dateInSeoul,
  DISCLAIMER,
  estimateCyclePhase,
  MIN_CALORIES,
} from "./calc.js";

const TODAY = "2026-12-14";
const goalIds = (result) => result.goals.map((g) => g.id);
const goalOf = (result, id) => result.goals.find((g) => g.id === id);

describe("BMI 구간 (대한비만학회 기준)", () => {
  test("18.5 미만은 저체중, 18.5부터 정상", () => {
    assert.equal(classifyBmi(18.4), "underweight");
    assert.equal(classifyBmi(18.5), "normal");
  });

  test("22.9까지 정상, 23부터 비만 전단계", () => {
    assert.equal(classifyBmi(22.9), "normal");
    assert.equal(classifyBmi(23), "preObese");
  });

  test("24.9까지 비만 전단계, 25부터 1단계 비만", () => {
    assert.equal(classifyBmi(24.9), "preObese");
    assert.equal(classifyBmi(25), "obese1");
  });

  test("30부터 2단계, 35부터 3단계 비만", () => {
    assert.equal(classifyBmi(29.9), "obese1");
    assert.equal(classifyBmi(30), "obese2");
    assert.equal(classifyBmi(34.9), "obese2");
    assert.equal(classifyBmi(35), "obese3");
  });

  test("BMI는 소수 첫째 자리로 반올림한다", () => {
    // 60 / 1.65² = 22.038...
    assert.equal(calcBmi(60, 165), 22);
    // 63.5 / 1.6² = 24.804...
    assert.equal(calcBmi(63.5, 160), 24.8);
  });
});

describe("기초대사량과 하루 권장 칼로리", () => {
  test("Mifflin-St Jeor 공식", () => {
    // 여: 10×60 + 6.25×165 − 5×30 − 161 = 1320.25
    assert.equal(calcBmr({ weightKg: 60, heightCm: 165, age: 30, sex: "female" }), 1320);
    // 남: 10×80 + 6.25×180 − 5×30 + 5 = 1780
    assert.equal(calcBmr({ weightKg: 80, heightCm: 180, age: 30, sex: "male" }), 1780);
  });

  test("활동계수를 곱한다", () => {
    assert.equal(calcTdee(1780, "moderate"), 2759); // 1780 × 1.55
    assert.equal(calcTdee(1000, "sedentary"), 1200);
    assert.equal(calcTdee(1000, "light"), 1375);
    assert.equal(calcTdee(1000, "active"), 1725);
  });
});

describe("목표 추천과 안전 규칙", () => {
  const base = { age: 30, activity: "light", lastPeriodStart: null, cycleLength: null };

  test("저체중이면 감량 목표가 없고 증량을 추천한다", () => {
    // 48 / 1.65² = 17.6
    const r = buildResult({ ...base, sex: "female", heightCm: 165, weightKg: 48 }, TODAY);
    assert.equal(r.bmiCategory, "underweight");
    assert.ok(!goalIds(r).includes("lose"));
    assert.equal(goalOf(r, "gain").recommended, true);
  });

  test("정상이면 유지를 추천하고 감량 목표는 있다", () => {
    const r = buildResult({ ...base, sex: "female", heightCm: 165, weightKg: 60 }, TODAY);
    assert.equal(r.bmiCategory, "normal");
    assert.equal(goalOf(r, "maintain").recommended, true);
    assert.ok(goalIds(r).includes("lose"));
  });

  test("비만 전단계 이상이면 감량을 추천한다", () => {
    // 80 / 1.75² = 26.1
    const r = buildResult({ ...base, sex: "male", heightCm: 175, weightKg: 80 }, TODAY);
    assert.equal(r.bmiCategory, "obese1");
    assert.equal(goalOf(r, "lose").recommended, true);
  });

  test("감량 칼로리는 TDEE − 500", () => {
    assert.equal(calcLoseCalories(2759, "male"), 2259);
  });

  test("감량 칼로리는 여성 1200 아래로 내려가지 않는다", () => {
    assert.equal(calcLoseCalories(1500, "female"), MIN_CALORIES.female);
    // 여 160cm 55kg 50세, 거의 운동 안 함: BMR 1139, TDEE 1367 → 867 대신 1200
    const r = buildResult(
      { ...base, age: 50, activity: "sedentary", sex: "female", heightCm: 160, weightKg: 55 },
      TODAY
    );
    assert.equal(r.tdee, 1367);
    assert.equal(goalOf(r, "lose").calories, 1200);
    assert.equal(goalOf(r, "lose").atMinimum, true);
  });

  test("감량 칼로리는 남성 1500 아래로 내려가지 않는다", () => {
    assert.equal(calcLoseCalories(1800, "male"), MIN_CALORIES.male);
    // 남 165cm 60kg 60세, 거의 운동 안 함: BMR 1336, TDEE 1603 → 1103 대신 1500
    const r = buildResult(
      { ...base, age: 60, activity: "sedentary", sex: "male", heightCm: 165, weightKg: 60 },
      TODAY
    );
    assert.equal(r.tdee, 1603);
    assert.equal(goalOf(r, "lose").calories, 1500);
  });

  test("최저선이 TDEE보다 높으면 감량 목표를 뺀다 (여성)", () => {
    // 여 150cm 45kg 60세, 거의 운동 안 함: TDEE 1112 < 1200
    const r = buildResult(
      { ...base, age: 60, activity: "sedentary", sex: "female", heightCm: 150, weightKg: 45 },
      TODAY
    );
    assert.equal(r.tdee, 1112);
    assert.ok(!goalIds(r).includes("lose"));
  });

  test("최저선이 TDEE보다 높으면 감량 목표를 뺀다 (남성)", () => {
    // 남 160cm 55kg 70세, 거의 운동 안 함: TDEE 1446 < 1500
    const r = buildResult(
      { ...base, age: 70, activity: "sedentary", sex: "male", heightCm: 160, weightKg: 55 },
      TODAY
    );
    assert.equal(r.tdee, 1446);
    assert.ok(!goalIds(r).includes("lose"));
  });

  test("최저선과 TDEE가 같아도 감량 목표를 뺀다 (경계값)", () => {
    // 여 150cm 44.85kg 45세: BMR 448.5 + 937.5 − 225 − 161 = 1000, TDEE 1000 × 1.2 = 1200
    const r = buildResult(
      { ...base, age: 45, activity: "sedentary", sex: "female", heightCm: 150, weightKg: 44.85 },
      TODAY
    );
    assert.equal(r.tdee, 1200);
    assert.equal(r.bmiCategory, "normal");
    assert.ok(!goalIds(r).includes("lose"));
  });

  test("TDEE가 최저선보다 1kcal만 높아도 감량 목표는 남는다", () => {
    // 여 150cm 45kg 45세: BMR 1001.5 → 1002, TDEE 1202 > 1200 → 감량 목표 1200(최저선)
    const r = buildResult(
      { ...base, age: 45, activity: "sedentary", sex: "female", heightCm: 150, weightKg: 45 },
      TODAY
    );
    assert.ok(r.tdee > MIN_CALORIES.female);
    assert.equal(goalOf(r, "lose").calories, 1200);
  });

  test("비만 전단계 이상인데 감량 목표가 빠지면 유지를 추천한다", () => {
    // 여 145cm 55kg 80세: BMI 26.2(1단계 비만), TDEE 1074 < 1200
    const r = buildResult(
      { ...base, age: 80, activity: "sedentary", sex: "female", heightCm: 145, weightKg: 55 },
      TODAY
    );
    assert.equal(r.bmiCategory, "obese1");
    assert.ok(!goalIds(r).includes("lose"));
    assert.equal(goalOf(r, "maintain").recommended, true);
  });

  test("만 19세 미만은 BMI 분류와 감량·증량 목표 없이 안내 문구를 준다", () => {
    const r = buildResult({ ...base, age: 15, sex: "male", heightCm: 170, weightKg: 85 }, TODAY);
    assert.equal(r.bmiCategory, null);
    assert.ok(!goalIds(r).includes("lose"));
    assert.ok(!goalIds(r).includes("gain"));
    assert.equal(r.notices.length, 1);
  });

  test("여성이 황체기면 컨디션 관리를 함께 추천한다", () => {
    const r = buildResult(
      {
        ...base,
        sex: "female",
        heightCm: 165,
        weightKg: 60,
        lastPeriodStart: "2026-11-24", // 12/14는 21일째 → 황체기
        cycleLength: 28,
      },
      TODAY
    );
    assert.equal(r.cyclePhase.phase, "luteal");
    assert.equal(goalOf(r, "condition").recommended, true);
    assert.equal(goalOf(r, "maintain").recommended, true);
  });

  test("결과와 가이드 맨 끝에 안내 문구가 있다", () => {
    const r = buildResult({ ...base, sex: "female", heightCm: 165, weightKg: 60 }, TODAY);
    const g = buildGuide(r, "maintain");
    assert.equal(Object.keys(r).at(-1), "disclaimer");
    assert.equal(Object.keys(g).at(-1), "disclaimer");
    assert.equal(g.disclaimer, DISCLAIMER);
  });
});

describe("생리 주기 단계 추정", () => {
  const cycle = { lastPeriodStart: "2026-12-01", cycleLength: 28 };
  const phaseOn = (today) => estimateCyclePhase(cycle, today).phase;

  test("1~5일째는 월경기", () => {
    assert.equal(phaseOn("2026-12-01"), "menstrual"); // 1일째
    assert.equal(phaseOn("2026-12-05"), "menstrual"); // 5일째
  });

  test("월경기 다음부터 배란기 무렵 전까지는 난포기", () => {
    assert.equal(phaseOn("2026-12-06"), "follicular"); // 6일째
    assert.equal(phaseOn("2026-12-12"), "follicular"); // 12일째
  });

  test("배란 추정일(28 − 14 = 14일째) 전후 1일은 배란기 무렵", () => {
    assert.equal(phaseOn("2026-12-13"), "ovulatory"); // 13일째
    assert.equal(phaseOn("2026-12-14"), "ovulatory"); // 14일째
    assert.equal(phaseOn("2026-12-15"), "ovulatory"); // 15일째
  });

  test("그 뒤부터 다음 생리 전까지는 황체기", () => {
    assert.equal(phaseOn("2026-12-16"), "luteal"); // 16일째
    assert.equal(phaseOn("2026-12-28"), "luteal"); // 28일째
  });

  test("주기가 지나면 다음 주기 1일째로 이어진다", () => {
    const p = estimateCyclePhase(cycle, "2026-12-29");
    assert.equal(p.phase, "menstrual");
    assert.equal(p.dayOfCycle, 1);
  });

  test("시작일이나 주기 값이 없으면 null", () => {
    assert.equal(estimateCyclePhase({ lastPeriodStart: null, cycleLength: 28 }, TODAY), null);
    assert.equal(estimateCyclePhase({ lastPeriodStart: "2026-12-01", cycleLength: null }, TODAY), null);
  });

  test("남성은 주기 단계를 계산하지 않는다", () => {
    const r = buildResult(
      { age: 30, activity: "light", sex: "male", heightCm: 175, weightKg: 70, ...cycle },
      TODAY
    );
    assert.equal(r.cyclePhase, null);
  });
});

describe("기록한 날 기준 재계산 (PATCH /api/records/[id])", () => {
  test("저장 시각(UTC)을 한국 시간 날짜로 바꾼다", () => {
    assert.equal(dateInSeoul("2026-12-01T14:59:59Z"), "2026-12-01"); // 한국 23:59
    assert.equal(dateInSeoul("2026-12-01T15:00:00Z"), "2026-12-02"); // 한국 다음 날 00:00
    assert.equal(dateInSeoul("2026-12-01T16:00:00+00:00"), "2026-12-02"); // Supabase 형식
  });

  test("목표를 나중에 바꿔도 주기 단계는 기록한 날 기준으로 추정한다", () => {
    const input = {
      age: 30,
      activity: "light",
      sex: "female",
      heightCm: 165,
      weightKg: 60,
      lastPeriodStart: "2026-11-24",
      cycleLength: 28,
    };
    // 한국 시간 12월 1일 오전 1시에 기록 → 8일째 난포기
    const recordedAt = "2026-11-30T16:00:00Z";
    const atRecord = buildResult(input, dateInSeoul(recordedAt));
    assert.equal(atRecord.cyclePhase.phase, "follicular");
    assert.equal(atRecord.cyclePhase.dayOfCycle, 8);

    // 같은 기록을 12월 14일에 "오늘" 기준으로 계산하면 21일째 황체기가 되어 버린다 (고치기 전 동작)
    const atToday = buildResult(input, TODAY);
    assert.equal(atToday.cyclePhase.phase, "luteal");

    // 기록한 날 기준이면 목표를 고를 때 컨디션 관리 추천도 기록 시점 단계를 따른다
    assert.equal(goalOf(atRecord, "condition").recommended, false);
    assert.equal(goalOf(atToday, "condition").recommended, true);
  });
});
