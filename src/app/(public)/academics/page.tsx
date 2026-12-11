import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export const metadata: Metadata = {
  title: "Academics",
};

export default function AcademicsPage() {
  return <PlaceholderPage pageKey="academics" />;
}
