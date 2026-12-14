"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button, Card, ErrorBox, Notice } from "@/components/ui";

// Supabase Auth 오류 코드 → 한국어 문구
const AUTH_ERRORS = {
  invalid_credentials: "이메일 또는 비밀번호가 올바르지 않습니다.",
  email_not_confirmed: "이메일 인증이 아직 끝나지 않았습니다. 받은 메일의 링크를 눌러 인증해 주세요.",
  user_already_exists: "이미 가입된 이메일입니다. 로그인해 주세요.",
  email_exists: "이미 가입된 이메일입니다. 로그인해 주세요.",
  weak_password: "비밀번호가 너무 약합니다. 더 길고 복잡하게 만들어 주세요.",
  email_address_invalid: "이메일 주소 형식이 올바르지 않습니다.",
  validation_failed: "이메일 주소와 비밀번호를 다시 확인해 주세요.",
  signup_disabled: "지금은 회원가입을 받지 않습니다.",
  over_email_send_rate_limit: "메일 발송 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
  over_request_rate_limit: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
};

function toKoreanAuthError(error) {
  if (error?.code && AUTH_ERRORS[error.code]) return AUTH_ERRORS[error.code];
  return "문제가 생겼습니다. 잠시 후 다시 시도해 주세요.";
}

const MODES = {
  login: { title: "로그인", submit: "로그인", loading: "로그인 중…" },
  signup: { title: "회원가입", submit: "가입하기", loading: "가입 중…" },
};

/**
 * @param {{ linkStatus: "code" | "error" | null }} props
 *   인증 메일 링크를 눌러 돌아왔는지(code), 링크가 잘못됐는지(error)
 */
export default function AuthForm({ linkStatus }) {
  const router = useRouter();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(
    linkStatus === "error"
      ? "인증 링크가 만료되었거나 올바르지 않습니다. 다시 로그인하거나 가입해 주세요."
      : ""
  );
  const [info, setInfo] = useState("");

  // 인증 메일의 링크를 눌러 이 화면으로 돌아온 경우를 처리한다.
  // 브라우저 클라이언트가 주소의 code를 세션으로 자동 교환한다.
  useEffect(() => {
    if (linkStatus !== "code") return;

    createClient()
      .auth.getSession()
      .then(({ data }) => {
        if (data.session) {
          router.replace("/");
          router.refresh();
        } else {
          setInfo("이메일 인증을 마쳤다면 아래에서 로그인해 주세요.");
        }
      });
  }, [linkStatus, router]);

  function switchMode(next) {
    setMode(next);
    setError("");
    setInfo("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setInfo("");

    if (!email.trim() || !password) {
      setError("이메일과 비밀번호를 모두 입력해 주세요.");
      return;
    }

    setLoading(true);
    const supabase = createClient();
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setError(toKoreanAuthError(error));
          return;
        }
        router.replace("/");
        router.refresh();
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { emailRedirectTo: `${window.location.origin}/login` },
      });
      if (error) {
        setError(toKoreanAuthError(error));
        return;
      }
      if (data.session) {
        // 이메일 확인을 쓰지 않는 설정이면 바로 로그인된다.
        router.replace("/");
        router.refresh();
        return;
      }
      // 이메일 확인이 필요한 설정
      setPassword("");
      setMode("login");
      setInfo(
        `${email.trim()} 주소로 확인 메일을 보냈습니다. 메일의 링크를 눌러 인증한 뒤 로그인해 주세요. 메일이 오지 않으면 스팸함을 확인하거나, 이미 가입한 이메일인지 확인해 주세요.`
      );
    } catch {
      setError("네트워크 연결을 확인한 뒤 다시 시도해 주세요.");
    } finally {
      setLoading(false);
    }
  }

  const m = MODES[mode];

  return (
    <Card>
      {/* 로그인 / 회원가입 전환 탭 */}
      <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-stone-100 p-1" role="tablist">
        {Object.entries(MODES).map(([key, { title }]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={mode === key}
            onClick={() => switchMode(key)}
            className={`min-h-10 rounded-lg text-sm font-semibold transition ${
              mode === key ? "bg-white text-rose-700 shadow-sm" : "text-stone-500 hover:text-stone-700"
            }`}
          >
            {title}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium text-stone-700">
            이메일
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-base focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-200"
          />
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-medium text-stone-700">
            비밀번호
          </label>
          <input
            id="password"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-base focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-200"
          />
          {mode === "signup" && (
            <p className="mt-1 text-xs text-stone-500">6자 이상으로 만들어 주세요.</p>
          )}
        </div>

        <ErrorBox messages={error ? [error] : []} />
        {info && <Notice>{info}</Notice>}

        <Button type="submit" loading={loading} loadingText={m.loading} className="w-full">
          {m.submit}
        </Button>
      </form>
    </Card>
  );
}
