import { RoleGuardLayout } from "@/components/layouts/role-guard-layout";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RoleGuardLayout expectedRole="ADMIN">{children}</RoleGuardLayout>;
}
