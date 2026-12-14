import AuthedShell from "@/components/AuthedShell";
import HealthFlow from "@/components/health/HealthFlow";

export default function Home() {
  return (
    <AuthedShell>
      <HealthFlow />
    </AuthedShell>
  );
}
