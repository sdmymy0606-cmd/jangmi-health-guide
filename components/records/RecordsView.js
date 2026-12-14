"use client";

// 내 기록 화면: 목록(최신순) ↔ 상세.
// 기록은 GET /api/records, BMI 분류와 고를 수 있는 목표 목록은 기록마다 /api/calc 에서 받아 표시만 한다.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card, ErrorBox, PageLoading } from "@/components/ui";
import RecordCard from "./RecordCard";
import RecordDetail from "./RecordDetail";
import { weightDiff } from "./format";
import Disclaimer from "@/components/health/Disclaimer";

class UnauthorizedError extends Error {}

// 기록 하나의 저장된 신체정보로 서버 계산 결과를 받는다. 실패하면 null (목록 표시는 계속한다).
async function fetchCalc(record) {
  try {
    const res = await fetch("/api/calc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        heightCm: record.height_cm,
        weightKg: record.weight_kg,
        age: record.age,
        sex: record.sex,
        activity: record.activity,
      }),
    });
    if (!res.ok) return null;
    return (await res.json()).result;
  } catch {
    return null;
  }
}

async function fetchRecords() {
  const res = await fetch("/api/records");
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) throw new Error("records");
  const { records } = await res.json();

  const results = await Promise.all(records.map(fetchCalc));
  const calcById = Object.fromEntries(records.map((r, i) => [r.id, results[i]]));
  return { records, calcById };
}

export default function RecordsView() {
  const router = useRouter();
  const [status, setStatus] = useState("loading"); // loading | error | ready
  const [records, setRecords] = useState([]);
  const [calcById, setCalcById] = useState({});
  const [selectedId, setSelectedId] = useState(null);

  function goLogin() {
    router.replace("/login");
    router.refresh();
  }

  function applyLoad(promise) {
    return promise
      .then((data) => {
        setRecords(data.records);
        setCalcById(data.calcById);
        setStatus("ready");
      })
      .catch((e) => {
        if (e instanceof UnauthorizedError) goLogin();
        else setStatus("error");
      });
  }

  useEffect(() => {
    applyLoad(fetchRecords());
    // 처음 한 번만 불러온다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function reload() {
    setStatus("loading");
    applyLoad(fetchRecords());
  }

  function openRecord(id) {
    setSelectedId(id);
    window.scrollTo({ top: 0 });
  }

  function handleUpdated(recordId, guideRow) {
    setRecords((prev) => prev.map((r) => (r.id === recordId ? { ...r, guides: [guideRow] } : r)));
  }

  function handleDeleted(recordId) {
    setRecords((prev) => prev.filter((r) => r.id !== recordId));
    setSelectedId(null);
  }

  if (status === "loading") return <PageLoading text="기록을 불러오는 중…" />;

  if (status === "error") {
    return (
      <Card className="space-y-3 text-center">
        <ErrorBox messages={["기록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요."]} />
        <Button variant="secondary" onClick={reload}>
          다시 불러오기
        </Button>
      </Card>
    );
  }

  const selected = records.find((r) => r.id === selectedId);
  if (selected) {
    return (
      <RecordDetail
        record={selected}
        calc={calcById[selected.id] ?? null}
        onBack={() => setSelectedId(null)}
        onUpdated={handleUpdated}
        onDeleted={handleDeleted}
        onUnauthorized={goLogin}
      />
    );
  }

  const disclaimerText =
    records.map((r) => r.guides?.[0]?.content?.disclaimer).find(Boolean) ??
    Object.values(calcById).find(Boolean)?.disclaimer;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">내 기록</h1>
          <p className="mt-1 text-sm text-stone-500">
            {records.length > 0 ? `모두 ${records.length}개 · 최신순` : "저장한 기록이 여기에 모여요."}
          </p>
        </div>
      </div>

      {records.length === 0 ? (
        <Card className="py-10 text-center">
          <p aria-hidden="true" className="text-4xl">🌱</p>
          <p className="mt-3 font-semibold text-stone-800">아직 저장한 기록이 없어요.</p>
          <p className="mt-1 text-sm text-stone-500">
            신체정보를 입력하고 목표를 고르면 기록이 저장돼요.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
          >
            첫 기록 만들기
          </Link>
        </Card>
      ) : (
        <ul className="space-y-3">
          {records.map((record, i) => (
            <li key={record.id}>
              <RecordCard
                record={record}
                calc={calcById[record.id]}
                diff={weightDiff(record, records[i + 1])}
                onOpen={openRecord}
              />
            </li>
          ))}
        </ul>
      )}

      {/* 필수 안내 문구: 목록 맨 아래. 문구는 서버가 준 것(가이드 또는 /api/calc 응답)을 쓴다. */}
      <Disclaimer text={disclaimerText} />
    </div>
  );
}
