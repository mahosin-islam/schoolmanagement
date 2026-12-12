import { Suspense } from "react";
import type { Metadata } from "next";
import { AcademicsPageContent } from "@/features/public/components/academics-page-content";
import {
  getPublicAcademicsOverview,
  type PublicAcademicsOverview,
} from "@/features/public/queries";

export const metadata: Metadata = {
  title: "Academics",
};

const FALLBACK_ACADEMICS: PublicAcademicsOverview = {
  schoolName: "School Management",
  currentYearName: "2026",
  classes: [],
  examinations: [],
};

async function AcademicsContentLoader() {
  const data = await getPublicAcademicsOverview().catch(
    () => FALLBACK_ACADEMICS,
  );
  return <AcademicsPageContent data={data} />;
}

export default function AcademicsPage() {
  return (
    <Suspense fallback={<AcademicsPageContent data={FALLBACK_ACADEMICS} />}>
      <AcademicsContentLoader />
    </Suspense>
  );
}
