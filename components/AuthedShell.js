// 로그인한 사용자용 화면 틀: 로그인 확인 + 상단 바(이동 링크, 로그아웃) + 본문.
// 쿠키(요청마다 다른 값)를 읽으므로 반드시 <Suspense> 안에서 렌더링한다. (cacheComponents)
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppHeader from "@/components/AppHeader";
import LogoutButton from "@/components/LogoutButton";
import NavLinks from "@/components/NavLinks";
import { PageLoading } from "@/components/ui";

async function Gate({ children }) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");

  return (
    <>
      <AppHeader nav={<NavLinks />}>
        <span className="hidden max-w-48 truncate text-sm text-stone-500 md:inline">
          {data.user.email}
        </span>
        <LogoutButton />
      </AppHeader>
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:py-10">{children}</main>
    </>
  );
}

export default function AuthedShell({ children }) {
  return (
    <Suspense
      fallback={
        <>
          <AppHeader />
          <PageLoading />
        </>
      }
    >
      <Gate>{children}</Gate>
    </Suspense>
  );
}
