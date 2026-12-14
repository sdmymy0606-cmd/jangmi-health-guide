// 내 기록 화면 표시용 서식 함수. (건강 계산·검증 로직은 두지 않는다)

const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "long",
  day: "numeric",
  weekday: "short",
});
const timeFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  hour: "numeric",
  minute: "2-digit",
});

export function formatDate(iso) {
  return dateFormat.format(new Date(iso));
}

export function formatTime(iso) {
  return timeFormat.format(new Date(iso));
}

export function formatKg(n) {
  return `${Number(n).toLocaleString("ko-KR", { maximumFractionDigits: 1 })}kg`;
}

/** 직전 기록과의 몸무게 차이(kg, 소수 첫째 자리). 직전 기록이 없으면 null. */
export function weightDiff(record, previous) {
  if (!previous) return null;
  return Math.round((Number(record.weight_kg) - Number(previous.weight_kg)) * 10) / 10;
}

/** 기록에 딸린 가이드 행 (기록마다 하나). 없으면 null. */
export function guideOf(record) {
  return record.guides?.[0] ?? null;
}
