import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppHeader from "@/components/AppHeader";
import { PageLoading } from "@/components/ui";
import AuthForm from "./AuthForm";

export const metadata = { title: "로그인 | 장미의 헬스가이드" };

// 이미 로그인했다면 입력 화면으로 보낸다.
// 쿠키와 searchParams(요청마다 다른 값)를 읽으므로 Suspense 안에 둔다. (cacheComponents)
async function LoginGate({ searchParams }) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (data.user) redirect("/");

  // 인증 메일 링크를 눌러 돌아온 경우: ?code=... 또는 ?error=...
  const params = await searchParams;
  const linkStatus = params.error || params.error_description ? "error" : params.code ? "code" : null;
  return <AuthForm linkStatus={linkStatus} />;
}

export default function LoginPage({ searchParams }) {
  return (
    <>
      <AppHeader />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-8 sm:py-12">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-stone-900">반가워요!</h1>
          <p className="mt-1 text-sm text-stone-500">
            로그인하고 내 몸에 맞는 건강 가이드를 받아 보세요.
          </p>
        </div>
        <Suspense fallback={<PageLoading />}>
          <LoginGate searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}
