// 화면 공통 UI 조각. 표시만 하고 계산·검증 로직은 두지 않는다.

export function Card({ className = "", children }) {
  return (
    <section
      className={`rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6 ${className}`}
    >
      {children}
    </section>
  );
}

export function Spinner({ className = "" }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`}
    />
  );
}

const BUTTON_STYLES = {
  primary:
    "bg-rose-600 text-white hover:bg-rose-700 focus-visible:outline-rose-600 disabled:bg-rose-300",
  secondary:
    "border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 focus-visible:outline-stone-400 disabled:text-stone-400",
};

export function Button({
  variant = "primary",
  loading = false,
  loadingText,
  className = "",
  children,
  ...props
}) {
  return (
    <button
      {...props}
      disabled={loading || props.disabled}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed ${BUTTON_STYLES[variant]} ${className}`}
    >
      {loading && <Spinner />}
      {loading && loadingText ? loadingText : children}
    </button>
  );
}

/** 폼 전체에 걸친 오류(네트워크, 서버 오류 등) */
export function ErrorBox({ messages }) {
  if (!messages || messages.length === 0) return null;
  return (
    <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
      {messages.map((m) => (
        <p key={m}>{m}</p>
      ))}
    </div>
  );
}

/** 안내 문구 (주의가 필요한 내용) */
export function Notice({ children, className = "" }) {
  return (
    <div className={`rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 ${className}`}>
      {children}
    </div>
  );
}

export function PageLoading({ text = "불러오는 중…" }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-stone-500" role="status">
      <Spinner />
      <span className="text-sm">{text}</span>
    </div>
  );
}
