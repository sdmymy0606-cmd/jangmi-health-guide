"use client";

// 정보 입력 → 결과 → 가이드 상세 흐름.
// 계산과 검증은 모두 서버 API(/api/calc, /api/records)가 한다. 이 컴포넌트는 보내고 표시만 한다.

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import HealthForm, { EMPTY_FORM } from "./HealthForm";
import ResultView from "./ResultView";
import GuideView from "./GuideView";

// 서버가 돌려준 한국어 오류 문구를 해당 입력칸 근처에 보여 주기 위해,
// 문구의 첫 단어(항목 이름)로 어느 칸의 오류인지 나눈다. (검증 자체는 서버가 한다)
// "몸무게"가 "키"보다 먼저 와야 하는 것처럼, 긴 이름부터 확인한다.
const FIELD_PREFIXES = [
  ["생리 시작일", "lastPeriodStart"],
  ["평균 주기", "cycleLength"],
  ["몸무게", "weightKg"],
  ["나이", "age"],
  ["성별", "sex"],
  ["활동량", "activity"],
  ["키", "heightCm"],
];

function splitErrors(messages) {
  const fieldErrors = {};
  const generalErrors = [];
  for (const msg of messages) {
    const hit = FIELD_PREFIXES.find(([prefix]) => msg.startsWith(prefix));
    if (hit) fieldErrors[hit[1]] = msg;
    else generalErrors.push(msg);
  }
  return { fieldErrors, generalErrors };
}

// 화면 입력값 → 요청 본문. 값은 그대로 보내고 판단은 서버에 맡긴다.
function toRequestBody(form) {
  const body = {
    heightCm: form.heightCm,
    weightKg: form.weightKg,
    age: form.age,
    sex: form.sex,
    activity: form.activity,
  };
  if (form.sex === "female") {
    body.lastPeriodStart = form.lastPeriodStart;
    body.cycleLength = form.cycleLength;
  }
  return body;
}

const NETWORK_ERROR = "네트워크 연결을 확인한 뒤 다시 시도해 주세요.";
const SERVER_ERROR = "잠시 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.";

export default function HealthFlow() {
  const router = useRouter();
  const [step, setStep] = useState("form"); // form | result | guide
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formErrors, setFormErrors] = useState([]);
  const [calculating, setCalculating] = useState(false);

  const [result, setResult] = useState(null);
  const [savingGoal, setSavingGoal] = useState(null);
  const [saveErrors, setSaveErrors] = useState([]);
  const [guide, setGuide] = useState(null);
  // 이번 결과로 이미 저장한 기록 id. 목표만 다시 고르면 새로 저장하지 않고 이 기록을 고친다.
  const [savedRecordId, setSavedRecordId] = useState(null);

  // 공통 요청 함수. 401이면 로그인 화면으로 보낸다.
  async function sendJson(url, body, method = "POST") {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.status === 401) {
      router.replace("/login");
      router.refresh();
      return null;
    }
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  }

  async function handleCalculate() {
    setCalculating(true);
    setFieldErrors({});
    setFormErrors([]);
    try {
      const res = await sendJson("/api/calc", toRequestBody(form));
      if (!res) return;
      if (res.status === 400) {
        const { fieldErrors, generalErrors } = splitErrors(res.data.errors ?? []);
        setFieldErrors(fieldErrors);
        setFormErrors(generalErrors);
        return;
      }
      if (res.status !== 200) {
        setFormErrors(res.data.errors ?? [SERVER_ERROR]);
        return;
      }
      setResult(res.data.result);
      setSavedRecordId(null);
      setSaveErrors([]);
      setStep("result");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setFormErrors([NETWORK_ERROR]);
    } finally {
      setCalculating(false);
    }
  }

  async function handleSelectGoal(goalId) {
    setSavingGoal(goalId);
    setSaveErrors([]);
    try {
      const res = savedRecordId
        ? await sendJson(`/api/records/${savedRecordId}`, { goal: goalId }, "PATCH")
        : await sendJson("/api/records", { ...toRequestBody(form), goal: goalId });
      if (!res) return;
      if (res.status !== 200 && res.status !== 201) {
        setSaveErrors(res.data.errors ?? [SERVER_ERROR]);
        return;
      }
      setSavedRecordId(res.data.record.id);
      setGuide(res.data.guide.content);
      setStep("guide");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setSaveErrors([NETWORK_ERROR]);
    } finally {
      setSavingGoal(null);
    }
  }

  function handleChange(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    // 고친 칸의 오류는 바로 지운다.
    if (fieldErrors[name]) setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  if (step === "guide" && guide) {
    return (
      <GuideView
        guide={guide}
        banner={
          <p className="rounded-xl bg-rose-100/70 px-3 py-2 text-sm font-medium text-rose-800" role="status">
            ✓ 기록이 저장되었어요.{" "}
            <Link href="/records" className="underline underline-offset-2">
              내 기록에서 보기
            </Link>
          </p>
        }
      >
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="secondary" onClick={() => setStep("result")} className="flex-1">
            다른 목표 보기
          </Button>
          <Button variant="secondary" onClick={() => setStep("form")} className="flex-1">
            정보 다시 입력
          </Button>
        </div>
      </GuideView>
    );
  }

  if (step === "result" && result) {
    return (
      <ResultView
        result={result}
        savingGoal={savingGoal}
        errors={saveErrors}
        onSelectGoal={handleSelectGoal}
        onEdit={() => setStep("form")}
      />
    );
  }

  return (
    <HealthForm
      form={form}
      fieldErrors={fieldErrors}
      formErrors={formErrors}
      loading={calculating}
      onChange={handleChange}
      onSubmit={handleCalculate}
    />
  );
}
