// 필수 안내 문구. 문구는 서버(API 응답의 disclaimer)가 준 것을 그대로 보여 준다.
export default function Disclaimer({ text }) {
  if (!text) return null;
  return (
    <aside
      role="note"
      aria-label="중요 안내"
      className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 sm:p-5"
    >
      <p className="mb-1 flex items-center gap-2 font-bold text-amber-900">
        <span aria-hidden="true">⚠️</span>
        꼭 읽어 주세요
      </p>
      <p className="text-sm leading-relaxed text-amber-900">{text}</p>
    </aside>
  );
}
