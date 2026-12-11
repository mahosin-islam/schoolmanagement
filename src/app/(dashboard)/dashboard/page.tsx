import { Suspense } from "react";
import { redirect } from "next/navigation";
import { GlobalLoadingView } from "@/components/shared/global-loading-view";
import { getDashboardPathForRole } from "@/config/navigation";
import { getServerSession } from "@/lib/auth/guards";

async function DashboardRedirector(): Promise<React.ReactNode> {
  const session = await getServerSession();

  if (!session?.user) {
    redirect("/login");
  }

  redirect(getDashboardPathForRole(session.user.role));
}

export default function DashboardIndexPage() {
  return (
    <Suspense fallback={<GlobalLoadingView />}>
      <DashboardRedirector />
    </Suspense>
  );
}
