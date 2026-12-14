"use client";

// 가이드 상세. /api/records 가 저장하고 돌려준 guides.content 를 그대로 보여 준다.

import { Button, Card, Notice } from "@/components/ui";
import Disclaimer from "./Disclaimer";

const nf = new Intl.NumberFormat("ko-KR");

function Section({ icon, title, items }) {
  if (!items || items.length === 0) return null;
  return (
    <Card>
      <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-stone-900">
        <span aria-hidden="true">{icon}</span>
        {title}
      </h2>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item} className="flex gap-2 text-sm leading-relaxed text-stone-700">
            <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-rose-400" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default function GuideView({ guide, onBackToGoals, onRestart }) {
  return (
    <div className="space-y-4">
      <p className="rounded-xl bg-rose-100/70 px-3 py-2 text-sm font-medium text-rose-800" role="status">
        ✓ 기록이 저장되었어요.
      </p>

      <Card className="bg-gradient-to-br from-rose-600 to-rose-500 text-white border-rose-600">
        <p className="text-sm text-rose-100">나의 목표</p>
        <h1 className="mt-1 text-2xl font-bold">{guide.goalLabel}</h1>
        <p className="mt-2 text-sm text-rose-50">
          하루 권장 칼로리 <strong className="text-lg text-white">{nf.format(guide.calories)}</strong> kcal
        </p>
      </Card>

      {guide.notices?.map((n) => (
        <Notice key={n}>{n}</Notice>
      ))}

      <Section icon="🍚" title="식사" items={guide.meal} />
      <Section icon="🏃" title="운동" items={guide.exercise} />
      <Section icon="🌙" title="생활습관" items={guide.lifestyle} />

      {guide.cyclePhase && (
        <Section
          icon="🌸"
          title={`주기 단계 팁 · ${guide.cyclePhase.label} (추정)`}
          items={guide.cycleTips}
        />
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="secondary" onClick={onBackToGoals} className="flex-1">
          다른 목표 보기
        </Button>
        <Button variant="secondary" onClick={onRestart} className="flex-1">
          정보 다시 입력
        </Button>
      </div>

      {/* 필수 안내 문구: 가이드 맨 아래 */}
      <Disclaimer text={guide.disclaimer} />
    </div>
  );
}
