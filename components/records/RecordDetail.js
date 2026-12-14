"use client";

// 기록 상세: 가이드 + 목표 바꾸기(PATCH) + 삭제(DELETE, 확인 후)

import { useState } from "react";
import { Button, Card, ErrorBox, Spinner } from "@/components/ui";
import GuideView from "@/components/health/GuideView";
import Disclaimer from "@/components/health/Disclaimer";
import { formatDate, formatKg, formatTime, guideOf } from "./format";

const SERVER_ERROR = "잠시 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.";
const NETWORK_ERROR = "네트워크 연결을 확인한 뒤 다시 시도해 주세요.";

function GoalChanger({ record, calc, currentGoal, onUpdated, onUnauthorized }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(null);
  const [errors, setErrors] = useState([]);

  async function choose(goalId) {
    setSaving(goalId);
    setErrors([]);
    try {
      const res = await fetch(`/api/records/${record.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal: goalId }),
      });
      if (res.status === 401) return onUnauthorized();
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors(data.errors ?? [SERVER_ERROR]);
        return;
      }
      onUpdated(record.id, data.guide);
      setOpen(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setErrors([NETWORK_ERROR]);
    } finally {
      setSaving(null);
    }
  }

  if (!open) {
    return (
      <Button variant="secondary" onClick={() => setOpen(true)} className="w-full sm:flex-1">
        목표 바꾸기
      </Button>
    );
  }

  return (
    <Card className="w-full">
      <h2 className="font-bold text-stone-900">목표 바꾸기</h2>
      <p className="mt-1 text-xs text-stone-500">
        목표를 바꾸면 가이드가 오늘 날짜 기준으로 다시 만들어져요. 주기 단계도 오늘 기준으로 다시 추정됩니다.
      </p>
      {calc ? (
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {calc.goals.map((g) => {
            const current = g.id === currentGoal;
            return (
              <button
                key={g.id}
                type="button"
                disabled={current || saving !== null}
                onClick={() => choose(g.id)}
                className={`flex min-h-11 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-sm transition disabled:cursor-not-allowed ${
                  current
                    ? "border-rose-500 bg-rose-50 text-rose-800"
                    : "border-stone-300 bg-white hover:border-rose-400 disabled:opacity-60"
                }`}
              >
                <span className="font-semibold">
                  {g.label}
                  {g.recommended && <span className="ml-1 text-xs text-rose-600">추천</span>}
                </span>
                <span className="shrink-0 text-xs text-stone-500">
                  {saving === g.id ? <Spinner /> : current ? "현재 목표" : `${g.calories.toLocaleString("ko-KR")}kcal`}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <p className="mt-3 text-sm text-stone-500">목표 목록을 불러오지 못했어요. 목록으로 돌아가 다시 열어 주세요.</p>
      )}
      <div className="mt-3 space-y-3">
        <ErrorBox messages={errors} />
        <Button variant="secondary" onClick={() => setOpen(false)} disabled={saving !== null} className="w-full">
          닫기
        </Button>
      </div>
    </Card>
  );
}

function DeleteRecord({ record, onDeleted, onUnauthorized }) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errors, setErrors] = useState([]);

  async function remove() {
    setDeleting(true);
    setErrors([]);
    try {
      const res = await fetch(`/api/records/${record.id}`, { method: "DELETE" });
      if (res.status === 401) return onUnauthorized();
      if (res.status !== 204) {
        const data = await res.json().catch(() => ({}));
        setErrors(data.errors ?? [SERVER_ERROR]);
        return;
      }
      onDeleted(record.id);
    } catch {
      setErrors([NETWORK_ERROR]);
    } finally {
      setDeleting(false);
    }
  }

  if (!confirming) {
    return (
      <Button
        variant="secondary"
        onClick={() => setConfirming(true)}
        className="w-full text-rose-700 sm:flex-1"
      >
        기록 삭제
      </Button>
    );
  }

  return (
    <div role="alertdialog" aria-labelledby={`del-${record.id}`} className="w-full rounded-2xl border-2 border-rose-300 bg-rose-50 p-4">
      <p id={`del-${record.id}`} className="font-bold text-rose-800">
        이 기록을 삭제할까요?
      </p>
      <p className="mt-1 text-sm text-rose-700">
        {formatDate(record.created_at)} 기록과 가이드가 함께 지워지며, 되돌릴 수 없어요.
      </p>
      <div className="mt-3">
        <ErrorBox messages={errors} />
      </div>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <Button onClick={remove} loading={deleting} loadingText="삭제 중…" className="flex-1">
          삭제하기
        </Button>
        <Button variant="secondary" onClick={() => setConfirming(false)} disabled={deleting} className="flex-1">
          취소
        </Button>
      </div>
    </div>
  );
}

export default function RecordDetail({ record, calc, onBack, onUpdated, onDeleted, onUnauthorized }) {
  const guide = guideOf(record);

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="text-sm font-semibold text-stone-600 hover:text-rose-700"
      >
        ← 내 기록 목록
      </button>

      <div>
        <h1 className="text-xl font-bold text-stone-900">{formatDate(record.created_at)}</h1>
        <p className="text-sm text-stone-500">
          {formatTime(record.created_at)} · 키 {Number(record.height_cm)}cm · 몸무게 {formatKg(record.weight_kg)} · {record.age}세
        </p>
      </div>

      {guide ? (
        <GuideView guide={guide.content}>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <GoalChanger
              record={record}
              calc={calc}
              currentGoal={guide.goal}
              onUpdated={onUpdated}
              onUnauthorized={onUnauthorized}
            />
            <DeleteRecord record={record} onDeleted={onDeleted} onUnauthorized={onUnauthorized} />
          </div>
        </GuideView>
      ) : (
        // 가이드가 없는 기록: 목표를 고르면 가이드가 새로 만들어진다.
        <div className="space-y-4">
          <Card>
            <p className="text-sm text-stone-600">이 기록에는 가이드가 없어요. 목표를 골라 가이드를 만들어 보세요.</p>
          </Card>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <GoalChanger record={record} calc={calc} currentGoal={null} onUpdated={onUpdated} onUnauthorized={onUnauthorized} />
            <DeleteRecord record={record} onDeleted={onDeleted} onUnauthorized={onUnauthorized} />
          </div>
          <Disclaimer text={calc?.disclaimer} />
        </div>
      )}
    </div>
  );
}
