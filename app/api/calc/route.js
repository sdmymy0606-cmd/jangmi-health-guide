// POST /api/calc — 입력을 검증하고 계산 결과와 목표 목록만 돌려준다. 저장하지 않는다.
import { errorResponse, readJson, requireUser } from "@/lib/api/helpers";
import { validateHealthInput } from "@/lib/health/validate";
import { buildResult } from "@/lib/health/calc";

export async function POST(request) {
  const auth = await requireUser();
  if (auth.response) return auth.response;

  const body = await readJson(request);
  if (body === null) return errorResponse(400, "요청 형식이 올바르지 않습니다.");

  const { errors, value } = validateHealthInput(body);
  if (errors.length > 0) return errorResponse(400, errors);

  return Response.json({ result: buildResult(value) });
}
