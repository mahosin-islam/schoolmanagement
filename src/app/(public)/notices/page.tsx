import { Suspense } from "react";
import type { Metadata } from "next";
import { NoticesPageContent } from "@/features/public/components/notices-page-content";
import {
  getPublicNoticesData,
  type PublicNoticesData,
} from "@/features/public/queries";

export const metadata: Metadata = {
  title: "Notices",
};

const FALLBACK_NOTICES: PublicNoticesData = {
  schoolName: "School Management",
  notices: [],
};

async function NoticesContentLoader() {
  const data = await getPublicNoticesData().catch(() => FALLBACK_NOTICES);
  return <NoticesPageContent data={data} />;
}

export default function NoticesPage() {
  return (
    <Suspense fallback={<NoticesPageContent data={FALLBACK_NOTICES} />}>
      <NoticesContentLoader />
    </Suspense>
  );
}
