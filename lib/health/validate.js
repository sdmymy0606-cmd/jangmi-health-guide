// 신체정보 입력 검증 (서버 전용).
// API Route에서만 사용한다. 클라이언트 컴포넌트에서 import하지 않는다.
// 순수 함수로 두어 node:test로 바로 테스트할 수 있게 했다.

export const SEX_VALUES = ["female", "male"];
export const ACTIVITY_VALUES = ["sedentary", "light", "moderate", "active"];

export const LIMITS = {
  heightCm: { min: 100, max: 250 },
  weightKg: { min: 20, max: 300 },
  age: { min: 10, max: 100 },
  cycleLength: { min: 20, max: 45 },
};

// 사용자 시간대(한국) 기준 오늘 날짜를 "YYYY-MM-DD"로 돌려준다.
// 서버(Vercel)는 UTC로 돌기 때문에 시간대를 명시하지 않으면 자정 무렵 하루가 어긋난다.
export function todayInSeoul(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function isBlank(v) {
  return v === undefined || v === null || (typeof v === "string" && v.trim() === "");
}

// 숫자 또는 숫자 문자열만 허용한다. 그 외는 NaN.
function toNumber(v) {
  if (typeof v === "number") return v;
  if (typeof v === "string" && v.trim() !== "") return Number(v);
  return NaN;
}

// "YYYY-MM-DD" 형식이면서 실제로 존재하는 날짜인지 확인한다. (예: 2026-02-30 거부)
export function isValidDateString(v) {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [y, m, d] = v.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
  );
}

// 필수 숫자 항목 하나를 검사한다.
function checkNumber(errors, raw, { name, unit, min, max, integer = false }) {
  if (isBlank(raw)) {
    errors.push(`${name}를 입력해 주세요.`);
    return null;
  }
  const n = toNumber(raw);
  if (!Number.isFinite(n)) {
    errors.push(`${name}는 숫자로 입력해 주세요.`);
    return null;
  }
  if (integer && !Number.isInteger(n)) {
    errors.push(`${name}는 정수로 입력해 주세요.`);
    return null;
  }
  if (n < min || n > max) {
    errors.push(`${name}는 ${min}~${max}${unit} 사이로 입력해 주세요.`);
    return null;
  }
  return n;
}

/**
 * 입력값을 검사한다.
 * @param {object} input 요청 본문 { heightCm, weightKg, age, sex, activity, lastPeriodStart?, cycleLength? }
 * @param {string} today 오늘 날짜 "YYYY-MM-DD" (테스트에서 고정하기 위해 인자로 받는다)
 * @returns {{ errors: string[], value: object|null }} 오류가 없으면 정리된 값을 돌려준다.
 */
export function validateHealthInput(input, today = todayInSeoul()) {
  const errors = [];

  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    return { errors: ["입력값 형식이 올바르지 않습니다."], value: null };
  }

  const heightCm = checkNumber(errors, input.heightCm, {
    name: "키",
    unit: "cm",
    ...LIMITS.heightCm,
  });
  const weightKg = checkNumber(errors, input.weightKg, {
    name: "몸무게",
    unit: "kg",
    ...LIMITS.weightKg,
  });
  const age = checkNumber(errors, input.age, {
    name: "나이",
    unit: "세",
    integer: true,
    ...LIMITS.age,
  });

  const sex = input.sex;
  if (!SEX_VALUES.includes(sex)) {
    errors.push("성별은 여성 또는 남성 중에서 선택해 주세요.");
  }

  const activity = input.activity;
  if (!ACTIVITY_VALUES.includes(activity)) {
    errors.push("활동량을 목록에서 선택해 주세요.");
  }

  // 생리 관련 항목은 여성일 때만 받는다. 남성이면 값이 와도 저장하지 않고 버린다.
  let lastPeriodStart = null;
  let cycleLength = null;
  if (sex === "female") {
    if (!isBlank(input.lastPeriodStart)) {
      if (!isValidDateString(input.lastPeriodStart)) {
        errors.push("생리 시작일은 올바른 날짜(YYYY-MM-DD)로 입력해 주세요.");
      } else if (input.lastPeriodStart > today) {
        // "YYYY-MM-DD" 문자열은 사전순 비교가 날짜순 비교와 같다.
        errors.push("생리 시작일은 오늘 이후 날짜로 입력할 수 없습니다.");
      } else {
        lastPeriodStart = input.lastPeriodStart;
      }
    }
    if (!isBlank(input.cycleLength)) {
      cycleLength = checkNumber(errors, input.cycleLength, {
        name: "평균 주기",
        unit: "일",
        integer: true,
        ...LIMITS.cycleLength,
      });
    }
  }

  if (errors.length > 0) return { errors, value: null };

  return {
    errors: [],
    value: { heightCm, weightKg, age, sex, activity, lastPeriodStart, cycleLength },
  };
}
