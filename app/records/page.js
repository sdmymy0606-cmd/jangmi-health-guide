import AuthedShell from "@/components/AuthedShell";
import RecordsView from "@/components/records/RecordsView";

export const metadata = { title: "내 기록 | 장미의 헬스가이드" };

export default function RecordsPage() {
  return (
    <AuthedShell>
      <RecordsView />
    </AuthedShell>
  );
}
