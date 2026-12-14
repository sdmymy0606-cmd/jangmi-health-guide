import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppHeader from "@/components/AppHeader";
import LogoutButton from "@/components/LogoutButton";
import { PageLoading } from "@/components/ui";
import HealthFlow from "@/components/health/HealthFlow";

// 로그인 확인. 쿠키(요청마다 다른 값)를 읽으므로 Suspense 안에 둔다. (cacheComponents)
async function HomeGate() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");

  return (
    <>
      <AppHeader>
        <span className="hidden max-w-48 truncate text-sm text-stone-500 sm:inline">
          {data.user.email}
        </span>
        <LogoutButton />
      </AppHeader>
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:py-10">
        <HealthFlow />
      </main>
    </>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <>
          <AppHeader />
          <PageLoading />
        </>
      }
    >
      <HomeGate />
    </Suspense>
  );
}
