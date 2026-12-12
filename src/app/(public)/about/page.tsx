import { Suspense } from "react";
import type { Metadata } from "next";
import { AboutPageContent } from "@/features/public/components/about-page-content";
import { getSchoolProfileInfo } from "@/features/students/queries";

export const metadata: Metadata = {
  title: "About",
};

const FALLBACK_SCHOOL = {
  name: "School Management",
  address: "Dhaka, Bangladesh",
  phone: null,
  email: null,
  website: null,
};

async function AboutContentLoader() {
  const school = await getSchoolProfileInfo().catch(() => FALLBACK_SCHOOL);
  return <AboutPageContent school={school} />;
}

export default function AboutPage() {
  return (
    <Suspense fallback={<AboutPageContent school={FALLBACK_SCHOOL} />}>
      <AboutContentLoader />
    </Suspense>
  );
}
