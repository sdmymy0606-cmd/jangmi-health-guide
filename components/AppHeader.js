import Link from "next/link";

// 상단 바. 오른쪽 영역(로그아웃 버튼 등)은 children으로 받는다.
export default function AppHeader({ children }) {
  return (
    <header className="border-b border-stone-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-bold text-rose-700">
          <span aria-hidden="true" className="text-xl">🌹</span>
          <span>장미의 헬스가이드</span>
        </Link>
        <div className="flex items-center gap-2">{children}</div>
      </div>
    </header>
  );
}
