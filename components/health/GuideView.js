"use client";

// 가이드 상세. /api/records 가 저장하고 돌려준 guides.content 를 그대로 보여 준다.

import { Card, Notice } from "@/components/ui";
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

/**
 * 가이드 상세. 새 기록 흐름과 내 기록 화면에서 함께 쓴다.
 * @param banner   맨 위에 보여 줄 알림 (선택)
 * @param children 가이드 아래, 안내 문구 위에 놓을 버튼 등 (선택)
 */
export default function GuideView({ guide, banner, children }) {
  return (
    <div className="space-y-4">
      {banner}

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

      {children}

      {/* 필수 안내 문구: 가이드 맨 아래 */}
      <Disclaimer text={guide.disclaimer} />
    </div>
  );
}
