import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getDashboardPathForRole } from "@/config/navigation";
import { AuthHeader } from "@/features/auth/components/auth-header";
import { getServerSession } from "@/lib/auth/guards";

async function RedirectIfAuthenticated() {
  const session = await getServerSession();
  if (session?.user) {
    redirect(getDashboardPathForRole(session.user.role));
  }
  return null;
}

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="bg-brand-aura flex min-h-screen w-full flex-col bg-surface/50">
      <Suspense fallback={null}>
        <RedirectIfAuthenticated />
      </Suspense>

      <AuthHeader />

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        {children}
      </main>
    </div>
  );
}
