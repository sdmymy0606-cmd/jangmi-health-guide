// API Route 공통 도우미 (서버 전용).
import "server-only";
import { createClient } from "@/lib/supabase/server";

/** 한국어 오류 메시지 응답. errors는 메시지 배열이다. */
export function errorResponse(status, errors) {
  return Response.json({ errors: Array.isArray(errors) ? errors : [errors] }, { status });
}

/**
 * 로그인 여부를 확인한다.
 * getUser()는 Supabase Auth 서버에 토큰을 확인하므로 쿠키 위조로 통과할 수 없다.
 * @returns {Promise<{ supabase, user } | { response: Response }>}
 */
export async function requireUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) {
    return { response: errorResponse(401, "로그인이 필요합니다.") };
  }
  return { supabase, user: data.user };
}

/** 요청 본문을 JSON으로 읽는다. 형식이 틀리면 null. */
export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUuid(v) {
  return typeof v === "string" && UUID_RE.test(v);
}

/** 검증된 입력값 → health_records 행 */
export function toRecordRow(value, userId) {
  return {
    user_id: userId,
    height_cm: value.heightCm,
    weight_kg: value.weightKg,
    age: value.age,
    sex: value.sex,
    activity: value.activity,
    last_period_start: value.lastPeriodStart,
    cycle_length: value.cycleLength,
  };
}

/** health_records 행 → 검증 함수 입력 형식 (numeric 컬럼은 문자열로 올 수 있어 숫자로 바꾼다) */
export function fromRecordRow(row) {
  return {
    heightCm: Number(row.height_cm),
    weightKg: Number(row.weight_kg),
    age: row.age,
    sex: row.sex,
    activity: row.activity,
    lastPeriodStart: row.last_period_start,
    cycleLength: row.cycle_length,
  };
}

/** 계산 결과 + 가이드 → guides 행 */
export function toGuideRow(result, guide) {
  return {
    goal: guide.goal,
    bmi: result.bmi,
    bmr: result.bmr,
    calories: guide.calories,
    cycle_phase: result.cyclePhase ? result.cyclePhase.phase : null,
    content: guide,
  };
}
