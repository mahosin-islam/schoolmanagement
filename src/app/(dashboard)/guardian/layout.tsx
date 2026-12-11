import { RoleGuardLayout } from "@/components/layouts/role-guard-layout";

export default function GuardianLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RoleGuardLayout expectedRole="GUARDIAN">{children}</RoleGuardLayout>;
}
