"use client";

// 기록 카드 한 장. 누르면 상세로 간다.

import { formatDate, formatKg, formatTime, guideOf } from "./format";

// 생리 전(황체기)·월경기에는 수분 때문에 체중이 일시적으로 늘 수 있다는 안내를 붙일 단계
const WATER_RETENTION_PHASES = ["luteal", "menstrual"];

function DiffBadge({ diff }) {
  if (diff === null) {
    return <span className="text-xs text-stone-400">첫 기록</span>;
  }
  if (diff === 0) {
    return <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-semibold text-stone-600">변화 없음</span>;
  }
  const up = diff > 0;
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
        up ? "bg-rose-100 text-rose-700" : "bg-stone-100 text-stone-700"
      }`}
      title="직전 기록 대비"
    >
      {up ? "+" : "−"}
      {formatKg(Math.abs(diff))}
    </span>
  );
}

export default function RecordCard({ record, calc, diff, onOpen }) {
  const guide = guideOf(record);
  const content = guide?.content;
  const phaseLabel = content?.cyclePhase?.label ?? null;
  const maybeCycle = diff > 0 && WATER_RETENTION_PHASES.includes(guide?.cycle_phase);

  const bmi = guide ? Number(guide.bmi).toFixed(1) : calc ? calc.bmi.toFixed(1) : "-";
  const category = calc ? (calc.bmiCategoryLabel ?? "분류 안 함") : null;

  return (
    <button
      type="button"
      onClick={() => onOpen(record.id)}
      className="w-full rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-sm transition hover:border-rose-300 hover:shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 sm:p-5"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-stone-900">{formatDate(record.created_at)}</p>
          <p className="text-xs text-stone-400">{formatTime(record.created_at)}</p>
        </div>
        <span aria-hidden="true" className="text-sm font-semibold text-rose-600">
          자세히 →
        </span>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs text-stone-500">몸무게</dt>
          <dd className="mt-0.5 flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-stone-900">{formatKg(record.weight_kg)}</span>
            <DiffBadge diff={diff} />
          </dd>
        </div>
        <div>
          <dt className="text-xs text-stone-500">BMI</dt>
          <dd className="mt-0.5">
            <span className="font-semibold text-stone-900">{bmi}</span>
            {category && <span className="ml-1 text-xs text-rose-700">{category}</span>}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-stone-500">목표</dt>
          <dd className="mt-0.5 font-semibold text-stone-900">{content?.goalLabel ?? "-"}</dd>
        </div>
        {phaseLabel && (
          <div>
            <dt className="text-xs text-stone-500">주기 단계 (추정)</dt>
            <dd className="mt-0.5 font-semibold text-rose-800">{phaseLabel}</dd>
          </div>
        )}
      </dl>

      {maybeCycle && (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
          🌸 이 기록은 {phaseLabel}로 추정돼요. 이 시기에는 몸에 수분이 머물러 체중이 일시적으로 늘 수 있어서,
          늘어난 몸무게는 <strong>주기 때문일 수 있어요.</strong>
        </p>
      )}
    </button>
  );
}
