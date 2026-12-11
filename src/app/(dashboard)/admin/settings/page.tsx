import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";

export const metadata: Metadata = {
  title: "School Settings",
};

export default function AdminSettingsPage() {
  return (
    <ModulePlaceholder
      titleKey="settings"
      description="Manage school profile, branding logo, grading scale, and Student ID prefix settings."
    />
  );
}
