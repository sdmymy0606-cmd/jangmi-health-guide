// 브라우저(클라이언트 컴포넌트)용 Supabase 클라이언트.
// publishable 키만 사용한다. 데이터 보호는 DB의 RLS 정책이 담당한다.
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );
}
