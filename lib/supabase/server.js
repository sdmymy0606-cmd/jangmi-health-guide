// 서버(Server Component, Route Handler, Server Function)용 Supabase 클라이언트.
// 요청마다 새로 만들어야 한다. 사용자별 쿠키(로그인 세션)를 다루므로 전역으로 공유하면 안 된다.
import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  // Next.js 16에서 cookies()는 비동기 함수다.
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Component 렌더링 중에는 쿠키를 쓸 수 없어 오류가 난다.
            // 세션 갱신은 Route Handler나 프록시에서 처리하므로 여기서는 무시해도 된다.
          }
        },
      },
    }
  );
}
