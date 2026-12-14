import Link from "next/link";

// 상단 바. 오른쪽 영역(로그아웃 버튼 등)은 children, 이동 링크는 nav로 받는다.
// 모바일에서는 이동 링크가 둘째 줄로 내려가 넘치지 않게 한다.
export default function AppHeader({ children, nav }) {
  return (
    <header className="border-b border-stone-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-bold text-rose-700">
          <span aria-hidden="true" className="text-xl">🌹</span>
          <span>장미의 헬스가이드</span>
        </Link>
        {nav && <div className="order-last w-full sm:order-none sm:w-auto">{nav}</div>}
        <div className="flex items-center gap-2">{children}</div>
      </div>
    </header>
  );
}
