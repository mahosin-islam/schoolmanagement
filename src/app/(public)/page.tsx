import { CoreModulesSection } from "@/features/landing/components/core-modules-section";
import { DashboardShowcaseSection } from "@/features/landing/components/dashboard-showcase-section";
import { FaqSection } from "@/features/landing/components/faq-section";
import { FinalCtaSection } from "@/features/landing/components/final-cta-section";
import { HeroSection } from "@/features/landing/components/hero-section";
import { HowItWorksSection } from "@/features/landing/components/how-it-works-section";
import { ProductSpotlightSection } from "@/features/landing/components/product-spotlight-section";
import { RoleWorkflowSection } from "@/features/landing/components/role-workflow-section";
import { SchoolMetricsStrip } from "@/features/landing/components/school-metrics-strip";

export default function HomePage() {
  return (
    <div className="w-full">
      <div className="bg-brand-aura w-full">
        <HeroSection />
        <DashboardShowcaseSection />
      </div>
      <SchoolMetricsStrip />
      <CoreModulesSection />
      <ProductSpotlightSection />
      <RoleWorkflowSection />
      <HowItWorksSection />
      <FaqSection />
      <FinalCtaSection />
    </div>
  );
}
