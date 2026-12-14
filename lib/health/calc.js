// BMI·기초대사량·권장 칼로리 계산, 목표 추천, 생리 주기 단계 추정, 가이드 생성 (서버 전용).
// API Route에서만 사용한다. 클라이언트 컴포넌트에서 import하지 않는다.
// 모든 함수는 순수 함수다. "오늘 날짜"도 인자로 받아 테스트에서 고정할 수 있게 했다.

import { todayInSeoul } from "./validate.js";

// 결과 화면 필수 안내 문구 (CLAUDE.md)
export const DISCLAIMER =
  "이 결과는 의학적 진단을 대신하지 않습니다. 생리 주기 단계는 추정치이며, 피임이나 임신 판단에 사용할 수 없습니다.";

// 활동계수 (TDEE = BMR × 활동계수)
export const ACTIVITY_FACTORS = {
  sedentary: 1.2, // 거의 운동하지 않음
  light: 1.375, // 가벼운 운동 주 1~3회
  moderate: 1.55, // 보통 운동 주 3~5회
  active: 1.725, // 강한 운동 주 6~7회
};

// 감량 목표 권장 칼로리 최저선(kcal).
// 근거: 의료진 감독 없이 하루 여성 1200kcal, 남성 1500kcal 아래로 줄이지 않도록 하는
// 널리 쓰이는 관행 기준. 계산값이 이보다 낮으면 이 값으로 올린다.
export const MIN_CALORIES = { female: 1200, male: 1500 };

// 감량 시 하루 TDEE에서 뺄 열량, 증량 시 더할 열량(kcal)
export const LOSE_DEFICIT = 500;
export const GAIN_SURPLUS = 300;

// 성인 BMI 기준을 적용할 수 있는 최소 나이(만 나이)
export const ADULT_AGE = 19;

export const BMI_CATEGORIES = {
  underweight: "저체중",
  normal: "정상",
  preObese: "비만 전단계",
  obese1: "1단계 비만",
  obese2: "2단계 비만",
  obese3: "3단계 비만",
};

export const GOAL_LABELS = {
  lose: "천천히 체중 감량",
  maintain: "지금 체중 유지",
  gain: "건강하게 체중 늘리기",
  strength: "근력·체력 키우기",
  condition: "컨디션 관리",
};

export const GOAL_IDS = Object.keys(GOAL_LABELS);

export const CYCLE_PHASE_LABELS = {
  menstrual: "월경기",
  follicular: "난포기",
  ovulatory: "배란기 무렵",
  luteal: "황체기",
};

export const MINOR_NOTICE =
  "만 19세 미만은 성장 중이라 성인 BMI 기준을 그대로 적용하기 어렵습니다. BMI 분류와 체중 감량·증량 목표는 보여 주지 않으며, 체중이 걱정된다면 보호자와 함께 소아청소년과 등 의료진과 상담해 주세요.";

const round1 = (n) => Math.round(n * 10) / 10;

// ---------------------------------------------------------
// BMI
// ---------------------------------------------------------

/** BMI = 체중(kg) / 키(m)². 소수 첫째 자리로 반올림한다. */
export function calcBmi(weightKg, heightCm) {
  const m = heightCm / 100;
  return round1(weightKg / (m * m));
}

/**
 * 대한비만학회 기준 BMI 구간.
 * 화면에 보이는 값(소수 첫째 자리)과 분류가 어긋나지 않도록 반올림한 BMI로 분류한다.
 */
export function classifyBmi(bmi) {
  if (bmi < 18.5) return "underweight";
  if (bmi < 23) return "normal";
  if (bmi < 25) return "preObese";
  if (bmi < 30) return "obese1";
  if (bmi < 35) return "obese2";
  return "obese3";
}

// ---------------------------------------------------------
// 기초대사량, 하루 권장 칼로리
// ---------------------------------------------------------

/** Mifflin-St Jeor 공식. 정수로 반올림한다. */
export function calcBmr({ weightKg, heightCm, age, sex }) {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return Math.round(sex === "male" ? base + 5 : base - 161);
}

/** 하루 권장 칼로리(TDEE) = BMR × 활동계수 */
export function calcTdee(bmr, activity) {
  return Math.round(bmr * ACTIVITY_FACTORS[activity]);
}

/** 감량 목표 칼로리. 최저선 아래로 내려가지 않는다. */
export function calcLoseCalories(tdee, sex) {
  return Math.max(tdee - LOSE_DEFICIT, MIN_CALORIES[sex]);
}

// ---------------------------------------------------------
// 생리 주기 단계 (추정)
// ---------------------------------------------------------

/**
 * 저장된 시각(예: health_records.created_at, UTC 타임스탬프)을 한국 시간 기준 날짜 "YYYY-MM-DD"로 바꾼다.
 * 기록을 다시 계산할 때 "오늘"이 아니라 "기록한 날" 기준으로 주기 단계를 추정하기 위해 쓴다.
 * 예: "2026-12-01T16:00:00Z"(한국 시간 12월 2일 오전 1시) → "2026-12-02"
 */
export function dateInSeoul(timestamp) {
  return todayInSeoul(new Date(timestamp));
}

function daysBetween(fromDate, toDate) {
  const toUtc = (s) => {
    const [y, m, d] = s.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(toDate) - toUtc(fromDate)) / 86400000);
}

/**
 * 생리 시작일과 평균 주기로 오늘의 주기 단계를 추정한다.
 * - 월경기: 주기 1~5일째
 * - 배란기 무렵: 배란 추정일(L-14일째) 전후 1일
 * - 난포기: 월경기 이후 ~ 배란기 무렵 전
 * - 황체기: 배란기 무렵 이후 ~ 다음 생리 전
 * 값이 하나라도 없으면 null.
 */
export function estimateCyclePhase({ lastPeriodStart, cycleLength }, today = todayInSeoul()) {
  if (!lastPeriodStart || !cycleLength) return null;
  const elapsed = daysBetween(lastPeriodStart, today);
  if (elapsed < 0) return null;

  // 시작일이 여러 주기 전이면 평균 주기로 이어서 계산한다. (오래될수록 오차가 커진다)
  const day = (elapsed % cycleLength) + 1;
  const ovulationDay = cycleLength - 14;

  let phase;
  if (day <= 5) phase = "menstrual";
  else if (Math.abs(day - ovulationDay) <= 1) phase = "ovulatory";
  else if (day < ovulationDay) phase = "follicular";
  else phase = "luteal";

  return { phase, label: CYCLE_PHASE_LABELS[phase], dayOfCycle: day, cycleLength };
}

// ---------------------------------------------------------
// 목표 목록과 추천
// ---------------------------------------------------------

/**
 * 계산 결과 전체를 만든다. /api/calc 응답과 기록 저장에 함께 쓴다.
 * @param {object} input validateHealthInput()이 돌려준 value
 * @param {string} today "YYYY-MM-DD"
 */
export function buildResult(input, today = todayInSeoul()) {
  const { heightCm, weightKg, age, sex, activity } = input;
  const isMinor = age < ADULT_AGE;

  const bmi = calcBmi(weightKg, heightCm);
  const bmiCategory = isMinor ? null : classifyBmi(bmi);
  const bmr = calcBmr({ weightKg, heightCm, age, sex });
  const tdee = calcTdee(bmr, activity);
  const cyclePhase = sex === "female" ? estimateCyclePhase(input, today) : null;

  // 목표별 권장 칼로리
  const loseCalories = calcLoseCalories(tdee, sex);
  const caloriesByGoal = {
    lose: loseCalories,
    maintain: tdee,
    gain: tdee + GAIN_SURPLUS,
    strength: tdee,
    condition: tdee,
  };

  // 보여 줄 목표 고르기
  let goalIds = [...GOAL_IDS];
  if (isMinor) {
    // 성인 기준이 맞지 않으므로 감량·증량 목표를 빼고 안내 문구만 보여 준다.
    goalIds = goalIds.filter((id) => id !== "lose" && id !== "gain");
  } else if (bmiCategory === "underweight") {
    // 안전 규칙: 저체중이면 감량 목표를 아예 보여 주지 않는다.
    goalIds = goalIds.filter((id) => id !== "lose");
  }
  // 최저선이 TDEE 이상이면 최저선을 지키면서 열량을 줄일 수 없으므로 감량 목표를 뺀다.
  if (MIN_CALORIES[sex] >= tdee) {
    goalIds = goalIds.filter((id) => id !== "lose");
  }

  // 추천 표시 (여러 개일 수 있다)
  const recommended = new Set();
  if (isMinor || bmiCategory === "normal") recommended.add("maintain");
  else if (bmiCategory === "underweight") recommended.add("gain");
  else if (goalIds.includes("lose")) recommended.add("lose"); // 비만 전단계 이상
  else recommended.add("maintain"); // 비만 전단계 이상이지만 감량 목표를 뺀 경우
  if (cyclePhase && (cyclePhase.phase === "menstrual" || cyclePhase.phase === "luteal")) {
    recommended.add("condition");
  }

  const goals = goalIds.map((id) => ({
    id,
    label: GOAL_LABELS[id],
    calories: caloriesByGoal[id],
    recommended: recommended.has(id),
    // 감량 칼로리가 최저선으로 올려졌는지 화면에서 알릴 수 있게 표시한다.
    ...(id === "lose" ? { atMinimum: loseCalories === MIN_CALORIES[sex] } : {}),
  }));

  const notices = [];
  if (isMinor) notices.push(MINOR_NOTICE);

  return {
    bmi,
    bmiCategory,
    bmiCategoryLabel: bmiCategory ? BMI_CATEGORIES[bmiCategory] : null,
    bmr,
    tdee,
    cyclePhase,
    goals,
    notices,
    disclaimer: DISCLAIMER, // 결과 맨 끝
  };
}

/** 선택한 목표가 이 결과에서 고를 수 있는 목표인지 확인한다. */
export function isGoalAllowed(result, goal) {
  return result.goals.some((g) => g.id === goal);
}

// ---------------------------------------------------------
// 가이드 문구
// ---------------------------------------------------------

const GOAL_GUIDES = {
  lose: {
    meal: [
      "끼니를 거르지 말고 하루 세 끼를 일정한 시간에 드세요.",
      "접시의 절반은 채소, 4분의 1은 단백질, 4분의 1은 통곡물로 채워 보세요.",
      "단 음료와 야식을 줄이는 것부터 시작하면 부담이 적습니다.",
    ],
    exercise: [
      "빠르게 걷기 같은 유산소 운동을 일주일에 150분 이상 목표로 해 보세요.",
      "주 2회 정도 근력 운동을 더하면 근육을 지키면서 감량할 수 있습니다.",
    ],
    lifestyle: [
      "한 주에 0.5kg 안팎으로 천천히 줄이는 것이 오래 유지하기 좋습니다.",
      "체중은 매일보다 같은 요일·같은 시간에 재서 흐름을 보세요.",
      "잠이 부족하면 식욕이 늘기 쉬우니 7시간 안팎으로 주무세요.",
    ],
  },
  maintain: {
    meal: [
      "지금처럼 골고루 드시되 단백질과 채소를 매 끼니 챙기세요.",
      "간식은 과일, 견과류, 유제품처럼 영양이 있는 것으로 골라 보세요.",
    ],
    exercise: [
      "유산소 운동 주 150분, 근력 운동 주 2회를 기본으로 유지해 보세요.",
      "오래 앉아 있다면 한 시간마다 일어나 몸을 움직이세요.",
    ],
    lifestyle: [
      "체중이 한 달 사이 2kg 넘게 변하면 식사와 활동량을 돌아보세요.",
      "규칙적인 수면과 충분한 물 섭취가 컨디션 유지에 도움이 됩니다.",
    ],
  },
  gain: {
    meal: [
      "한 번에 많이 먹기 어렵다면 하루 4~5끼로 나눠 드세요.",
      "밥·빵 같은 탄수화물과 함께 고기·생선·달걀·콩 등 단백질을 매 끼니 드세요.",
      "견과류, 우유, 바나나처럼 열량과 영양이 함께 있는 간식을 활용하세요.",
    ],
    exercise: [
      "주 2~3회 근력 운동으로 늘어난 열량이 근육으로 가도록 도와주세요.",
      "유산소 운동은 가볍게 하고, 운동 뒤에는 간단한 간식을 챙기세요.",
    ],
    lifestyle: [
      "한 주에 0.25~0.5kg 정도 천천히 늘리는 것을 목표로 하세요.",
      "식욕이 계속 없거나 이유 없이 체중이 줄면 의료진과 상담해 주세요.",
    ],
  },
  strength: {
    meal: [
      "체중 1kg당 하루 1.2~1.6g 정도의 단백질을 여러 끼니에 나눠 드세요.",
      "운동 전후 1~2시간 안에 탄수화물과 단백질을 함께 드시면 회복에 좋습니다.",
    ],
    exercise: [
      "스쿼트, 푸시업, 로우처럼 큰 근육을 쓰는 운동을 주 2~3회 해 보세요.",
      "무게나 횟수는 조금씩 늘리고, 같은 부위는 하루 이상 쉬게 하세요.",
      "체력을 위해 주 2~3회 20~30분 유산소 운동을 함께 하세요.",
    ],
    lifestyle: [
      "근육은 쉬는 동안 자라므로 잠을 충분히 주무세요.",
      "통증이 있으면 무리하지 말고 쉬거나 강도를 낮추세요.",
    ],
  },
  condition: {
    meal: [
      "철분(살코기, 시금치, 콩)과 마그네슘(견과류, 통곡물)이 든 음식을 챙기세요.",
      "카페인과 짠 음식을 줄이면 붓기와 피로감 완화에 도움이 될 수 있습니다.",
    ],
    exercise: [
      "걷기, 스트레칭, 요가처럼 몸에 부담이 적은 운동을 해 보세요.",
      "몸 상태가 좋은 날과 힘든 날에 맞춰 강도를 조절하세요.",
    ],
    lifestyle: [
      "평소보다 피곤하다면 30분 일찍 잠자리에 드는 것만으로도 도움이 됩니다.",
      "따뜻한 물로 샤워하거나 배를 따뜻하게 하면 불편감을 덜 수 있습니다.",
      "증상이 평소와 다르게 심하면 의료진과 상담해 주세요.",
    ],
  },
};

const CYCLE_TIPS = {
  menstrual: [
    "월경기에는 피로하거나 아랫배가 불편할 수 있어요. 무리한 운동보다 가벼운 활동을 권합니다.",
    "출혈로 잃는 철분을 채우도록 살코기, 달걀, 콩류를 챙겨 드세요.",
  ],
  follicular: [
    "난포기에는 비교적 몸이 가볍게 느껴질 수 있어 운동 강도를 조금 높이기 좋은 시기입니다.",
    "새로운 운동이나 식단 습관을 시작해 보기에 알맞습니다.",
  ],
  ovulatory: [
    "배란기 무렵에는 컨디션이 좋은 경우가 많지만, 사람에 따라 아랫배가 살짝 불편할 수 있습니다.",
    "평소 루틴을 유지하면서 물을 충분히 드세요.",
  ],
  luteal: [
    "황체기에는 식욕이 늘고 붓기가 생기기 쉬워요. 짠 음식과 단 간식을 조금 줄여 보세요.",
    "생리 전에는 호르몬 변화로 몸에 수분이 머물러 체중이 일시적으로 0.5~2kg 늘 수 있습니다. 지방이 늘어난 것이 아니니 생리가 끝난 뒤 다시 재 보세요.",
    "피곤하면 운동 강도를 낮추고 잠을 충분히 주무세요.",
  ],
};

/**
 * 선택한 목표와 추정 주기 단계로 가이드를 만든다. guides.content(jsonb)에 그대로 저장한다.
 * @param {object} result buildResult()의 결과
 * @param {string} goal 목표 id (isGoalAllowed로 미리 확인한 값)
 */
export function buildGuide(result, goal) {
  const target = result.goals.find((g) => g.id === goal);
  const base = GOAL_GUIDES[goal];

  const notices = [...result.notices];
  if (goal === "lose" && target.atMinimum) {
    notices.push(
      `감량 권장 칼로리는 안전을 위해 최저선(${target.calories}kcal) 아래로 내려가지 않게 맞췄습니다.`
    );
  }

  return {
    goal,
    goalLabel: GOAL_LABELS[goal],
    calories: target.calories,
    meal: [...base.meal],
    exercise: [...base.exercise],
    lifestyle: [...base.lifestyle],
    cyclePhase: result.cyclePhase,
    // 주기 단계는 추정치이므로 참고용 팁으로만 덧붙인다.
    cycleTips: result.cyclePhase ? [...CYCLE_TIPS[result.cyclePhase.phase]] : null,
    notices,
    disclaimer: DISCLAIMER, // 결과 맨 끝
  };
}
