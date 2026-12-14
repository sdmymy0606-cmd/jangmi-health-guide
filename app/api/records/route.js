// POST /api/records — 검증·계산 후 선택한 목표의 가이드와 함께 저장한다.
// GET  /api/records — 내 기록 목록(가이드 포함, 최신순)
import {
  errorResponse,
  readJson,
  requireUser,
  toGuideRow,
  toRecordRow,
} from "@/lib/api/helpers";
import { validateHealthInput } from "@/lib/health/validate";
import { buildGuide, buildResult, isGoalAllowed } from "@/lib/health/calc";

export async function POST(request) {
  const auth = await requireUser();
  if (auth.response) return auth.response;
  const { supabase, user } = auth;

  const body = await readJson(request);
  if (body === null) return errorResponse(400, "요청 형식이 올바르지 않습니다.");

  const { errors, value } = validateHealthInput(body);
  if (errors.length > 0) return errorResponse(400, errors);

  const result = buildResult(value);

  // 목표는 이번 결과에서 보여 준 목록 안에서만 고를 수 있다. (저체중의 감량 목표 등 차단)
  if (!body.goal) return errorResponse(400, "목표를 선택해 주세요.");
  if (!isGoalAllowed(result, body.goal)) {
    return errorResponse(400, "선택한 목표는 지금 결과에서 고를 수 없습니다.");
  }
  const guide = buildGuide(result, body.goal);

  const { data: record, error: recordError } = await supabase
    .from("health_records")
    .insert(toRecordRow(value, user.id))
    .select()
    .single();
  if (recordError) {
    console.error("health_records 저장 실패:", recordError.message);
    return errorResponse(500, "기록을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }

  const { data: savedGuide, error: guideError } = await supabase
    .from("guides")
    .insert({ ...toGuideRow(result, guide), record_id: record.id, user_id: user.id })
    .select()
    .single();
  if (guideError) {
    // 트랜잭션이 없으므로 가이드 저장에 실패하면 방금 만든 기록을 지워 반쪽 데이터를 남기지 않는다.
    console.error("guides 저장 실패:", guideError.message);
    await supabase.from("health_records").delete().eq("id", record.id);
    return errorResponse(500, "가이드를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }

  return Response.json({ record, guide: savedGuide, result }, { status: 201 });
}

export async function GET() {
  const auth = await requireUser();
  if (auth.response) return auth.response;
  const { supabase, user } = auth;

  // RLS가 본인 행만 돌려주지만, user_id 조건을 함께 걸어 의도를 분명히 하고 인덱스를 타게 한다.
  const { data, error } = await supabase
    .from("health_records")
    .select("*, guides(*)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("기록 조회 실패:", error.message);
    return errorResponse(500, "기록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }

  return Response.json({ records: data });
}
