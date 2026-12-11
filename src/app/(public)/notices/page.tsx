import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export const metadata: Metadata = {
  title: "Notices",
};

export default function NoticesPage() {
  return <PlaceholderPage pageKey="notices" />;
}
