import { RoleGuardLayout } from "@/components/layouts/role-guard-layout";

export default function StaffLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <RoleGuardLayout expectedRole="STAFF">{children}</RoleGuardLayout>;
}
