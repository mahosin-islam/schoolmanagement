import { Suspense } from "react";
import type { Metadata } from "next";
import { ContactPageContent } from "@/features/public/components/contact-page-content";
import { getSchoolProfileInfo } from "@/features/students/queries";

export const metadata: Metadata = {
  title: "Contact",
};

const FALLBACK_SCHOOL = {
  name: "School Management",
  address: "Dhaka, Bangladesh",
  phone: null,
  email: null,
  website: null,
};

async function ContactContentLoader() {
  const school = await getSchoolProfileInfo().catch(() => FALLBACK_SCHOOL);
  return <ContactPageContent school={school} />;
}

export default function ContactPage() {
  return (
    <Suspense fallback={<ContactPageContent school={FALLBACK_SCHOOL} />}>
      <ContactContentLoader />
    </Suspense>
  );
}
