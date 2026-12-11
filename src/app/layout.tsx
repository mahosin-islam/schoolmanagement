import { Suspense } from "react";
import type { Metadata } from "next";
import { Hind_Siliguri, Newsreader, Plus_Jakarta_Sans } from "next/font/google";
import { NavigationProgress } from "@/components/shared/navigation-progress";
import { LanguageProvider } from "@/lib/i18n/language-provider";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-newsreader",
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "School Management",
    template: "%s | School Management",
  },
  description:
    "Modern School Management System for academics, fees, and results.",
  icons: {
    icon: "/icons/favicon.svg",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${newsreader.variable} ${hindSiliguri.variable}`}
    >
      <body className="min-h-screen bg-background text-foreground font-sans antialiased">
        <LanguageProvider>
          <Suspense fallback={null}>
            <NavigationProgress />
          </Suspense>
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
