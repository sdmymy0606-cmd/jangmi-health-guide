"use client";

// 결과 화면. 모든 수치와 분류, 목표 목록은 /api/calc 응답을 그대로 보여 준다.

import { Button, Card, ErrorBox, Notice, Spinner } from "@/components/ui";
import Disclaimer from "./Disclaimer";

const nf = new Intl.NumberFormat("ko-KR");

function Stat({ label, value, unit, sub }) {
  return (
    <Card className="p-4 sm:p-5">
      <p className="text-xs font-medium text-stone-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-stone-900">
        {value}
        {unit && <span className="ml-1 text-sm font-medium text-stone-500">{unit}</span>}
      </p>
      {sub && <p className="mt-1 text-sm font-semibold text-rose-700">{sub}</p>}
    </Card>
  );
}

function GoalCard({ goal, saving, disabled, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(goal.id)}
      disabled={disabled}
      className={`group flex w-full items-center justify-between gap-3 rounded-2xl border bg-white p-4 text-left shadow-sm transition hover:border-rose-400 hover:shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 disabled:cursor-not-allowed disabled:opacity-60 ${
        goal.recommended ? "border-rose-300 ring-1 ring-rose-200" : "border-stone-200"
      }`}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-stone-900">{goal.label}</span>
          {goal.recommended && (
            <span className="rounded-full bg-rose-600 px-2 py-0.5 text-xs font-semibold text-white">
              추천
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-stone-600">
          하루 <strong className="text-stone-900">{nf.format(goal.calories)}</strong> kcal
          {goal.atMinimum && (
            <span className="ml-1 text-xs text-amber-700">(안전 최저선 적용)</span>
          )}
        </p>
      </div>
      <span className="shrink-0 text-sm font-semibold text-rose-600">
        {saving ? (
          <span className="flex items-center gap-1">
            <Spinner /> 저장 중…
          </span>
        ) : (
          <>이 목표로 →</>
        )}
      </span>
    </button>
  );
}

export default function ResultView({ result, savingGoal, errors, onSelectGoal, onEdit }) {
  const phase = result.cyclePhase;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">나의 결과</h1>
          <p className="mt-1 text-sm text-stone-500">입력한 정보로 계산한 결과예요.</p>
        </div>
        <Button variant="secondary" onClick={onEdit} className="min-h-9 px-3 py-1.5">
          정보 다시 입력
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat
          label="BMI"
          value={result.bmi.toFixed(1)}
          sub={result.bmiCategoryLabel ?? "성인 기준 분류 안 함"}
        />
        <Stat label="기초대사량" value={nf.format(result.bmr)} unit="kcal" />
        <Stat label="하루 권장 칼로리" value={nf.format(result.tdee)} unit="kcal" />
      </div>

      {phase && (
        <Card className="border-rose-200 bg-rose-50/50">
          <p className="text-xs font-medium text-stone-500">생리 주기 단계 (추정)</p>
          <p className="mt-1 text-lg font-bold text-rose-800">{phase.label}</p>
          <p className="mt-1 text-sm text-stone-600">
            {phase.cycleLength}일 주기 중 {phase.dayOfCycle}일째로 추정돼요. 가이드에 참고로만 반영합니다.
          </p>
        </Card>
      )}

      {result.notices.map((n) => (
        <Notice key={n}>{n}</Notice>
      ))}

      <div>
        <h2 className="text-lg font-bold text-stone-900">목표를 골라 주세요</h2>
        <p className="mt-1 text-sm text-stone-500">
          고르면 기록이 저장되고, 목표에 맞는 가이드를 보여 드려요.
        </p>
        <div className="mt-3 space-y-3">
          {result.goals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              saving={savingGoal === goal.id}
              disabled={savingGoal !== null}
              onSelect={onSelectGoal}
            />
          ))}
        </div>
        <div className="mt-3">
          <ErrorBox messages={errors} />
        </div>
      </div>

      <Disclaimer text={result.disclaimer} />
    </div>
  );
}
