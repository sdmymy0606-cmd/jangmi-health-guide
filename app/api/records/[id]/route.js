// PATCH  /api/records/:id — 목표를 바꾸고 가이드를 다시 만든다.
// DELETE /api/records/:id — 기록을 삭제한다. (guides는 on delete cascade로 함께 삭제)
import {
  errorResponse,
  logDbError,
  fromRecordRow,
  isUuid,
  readJson,
  requireUser,
  toGuideRow,
} from "@/lib/api/helpers";
import { validateHealthInput } from "@/lib/health/validate";
import { buildGuide, buildResult, dateInSeoul, isGoalAllowed } from "@/lib/health/calc";

const NOT_FOUND = "기록을 찾을 수 없습니다.";

export async function PATCH(request, { params }) {
  const auth = await requireUser();
  if (auth.response) return auth.response;
  const { supabase, user } = auth;

  // Next.js 16에서 params는 Promise다.
  const { id } = await params;
  if (!isUuid(id)) return errorResponse(404, NOT_FOUND);

  const body = await readJson(request);
  if (body === null) return errorResponse(400, "요청 형식이 올바르지 않습니다.");
  if (!body.goal) return errorResponse(400, "목표를 선택해 주세요.");

  // RLS 때문에 남의 기록은 조회되지 않으므로 404가 된다.
  const { data: record, error: recordError } = await supabase
    .from("health_records")
    .select()
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (recordError) {
    logDbError("기록 조회 실패", recordError);
    return errorResponse(500, "기록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }
  if (!record) return errorResponse(404, NOT_FOUND);

  // 저장된 값도 지금 검증 규칙으로 다시 확인한 뒤 계산한다.
  const { errors, value } = validateHealthInput(fromRecordRow(record));
  if (errors.length > 0) return errorResponse(400, errors);

  // 생리 주기 단계는 오늘이 아니라 기록한 날(created_at, 한국 시간) 기준으로 추정한다.
  // 그래야 목표를 바꿔도 기록 시점의 단계가 유지되고, 그 기록의 몸무게 변화와 맞게 해석된다.
  const result = buildResult(value, dateInSeoul(record.created_at));
  if (!isGoalAllowed(result, body.goal)) {
    return errorResponse(400, "선택한 목표는 이 기록에서 고를 수 없습니다.");
  }
  const guideRow = toGuideRow(result, buildGuide(result, body.goal));

  // 기록마다 가이드는 하나다. 있으면 고치고, 없으면 새로 만든다.
  const { data: updated, error: updateError } = await supabase
    .from("guides")
    .update(guideRow)
    .eq("record_id", id)
    .eq("user_id", user.id)
    .select();
  if (updateError) {
    logDbError("가이드 수정 실패", updateError);
    return errorResponse(500, "가이드를 바꾸지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }

  let guide = updated[0];
  if (!guide) {
    const { data: inserted, error: insertError } = await supabase
      .from("guides")
      .insert({ ...guideRow, record_id: id, user_id: user.id })
      .select()
      .single();
    if (insertError) {
      logDbError("가이드 생성 실패", insertError);
      return errorResponse(500, "가이드를 바꾸지 못했습니다. 잠시 후 다시 시도해 주세요.");
    }
    guide = inserted;
  }

  return Response.json({ record, guide, result });
}

export async function DELETE(request, { params }) {
  const auth = await requireUser();
  if (auth.response) return auth.response;
  const { supabase, user } = auth;

  const { id } = await params;
  if (!isUuid(id)) return errorResponse(404, NOT_FOUND);

  // 지워진 행을 돌려받아, 없는 기록(또는 남의 기록)이면 404로 알린다.
  const { data, error } = await supabase
    .from("health_records")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id");
  if (error) {
    logDbError("기록 삭제 실패", error);
    return errorResponse(500, "기록을 삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }
  if (data.length === 0) return errorResponse(404, NOT_FOUND);

  return new Response(null, { status: 204 });
}
