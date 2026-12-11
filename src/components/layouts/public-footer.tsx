"use client";

import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { SITE_CONFIG } from "@/config/site";
import { useLanguage } from "@/lib/i18n/language-provider";

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M13.5 21v-8.2h2.8l.4-3.2h-3.2V7.6c0-.9.3-1.6 1.6-1.6h1.7V3.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H7.4v3.2h2.7V21h3.4z" />
    </svg>
  );
}

function YouTubeIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M21.6 7.2a2.8 2.8 0 0 0-2-2C17.8 4.7 12 4.7 12 4.7s-5.8 0-7.6.5a2.8 2.8 0 0 0-2 2C2 9 2 12 2 12s0 3 .4 4.8a2.8 2.8 0 0 0 2 2c1.8.5 7.6.5 7.6.5s5.8 0 7.6-.5a2.8 2.8 0 0 0 2-2c.4-1.8.4-4.8.4-4.8s0-3-.4-4.8zM10 15.1V8.9L15.2 12 10 15.1z" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect width="18" height="18" x="3" y="3" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function PublicFooter() {
  const { t } = useLanguage();

  const socialItems = [
    {
      label: t.footer.social.facebook,
      href: SITE_CONFIG.social.facebook,
      Icon: FacebookIcon,
    },
    {
      label: t.footer.social.youtube,
      href: SITE_CONFIG.social.youtube,
      Icon: YouTubeIcon,
    },
    {
      label: t.footer.social.instagram,
      href: SITE_CONFIG.social.instagram,
      Icon: InstagramIcon,
    },
  ] as const;

  const columns = [
    {
      title: t.footer.columns.school,
      links: [
        { label: t.footer.links.home, href: "/" },
        { label: t.footer.links.aboutUs, href: "/about" },
        { label: t.footer.links.academics, href: "/academics" },
        { label: t.footer.links.admissions, href: "/admissions" },
      ],
    },
    {
      title: t.footer.columns.portals,
      links: [
        { label: t.footer.links.signIn, href: "/login" },
        { label: t.footer.links.guardianRegister, href: "/register" },
        { label: t.footer.links.roleDashboard, href: "/dashboard" },
        { label: t.footer.links.resetPassword, href: "/forgot-password" },
      ],
    },
    {
      title: t.footer.columns.information,
      links: [
        { label: t.footer.links.notices, href: "/notices" },
        { label: t.footer.links.contactOffice, href: "/contact" },
        { label: t.footer.links.verifyEmail, href: "/verify-email" },
      ],
    },
    {
      title: t.footer.columns.legal,
      links: [
        { label: t.footer.links.privacyPolicy, href: "/privacy" },
        { label: t.footer.links.termsConditions, href: "/terms" },
      ],
    },
  ] as const;

  return (
    <footer className="border-t border-border bg-background">
      <div className="w-full px-4 pb-8 pt-14 sm:px-6 lg:px-10 xl:px-14">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Brand, contact details, and social links */}
          <div className="space-y-5 lg:col-span-4">
            <BrandLogo />

            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              {t.brand.tagline}
            </p>

            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary/80" />
                <span>{t.brand.address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="size-4 shrink-0 text-primary/80" />
                <span>{SITE_CONFIG.contact.phone}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="size-4 shrink-0 text-primary/80" />
                <a
                  href={`mailto:${SITE_CONFIG.contact.email}`}
                  className="transition-colors hover:text-foreground"
                >
                  {SITE_CONFIG.contact.email}
                </a>
              </li>
            </ul>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {socialItems.map(({ label, href, Icon }) => (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary-soft hover:text-primary-soft-foreground"
                >
                  <Icon className="size-3.5" />
                  <span>{label}</span>
                </a>
              ))}
            </div>
          </div>

          {/* Structured navigation columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
            {columns.map((column) => (
              <div key={column.title}>
                <h3 className="text-sm font-semibold text-foreground">
                  {column.title}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {column.links.map((item) => (
                    <li key={item.href + item.label}>
                      <Link
                        href={item.href}
                        className="text-sm text-muted-foreground transition-colors hover:text-primary"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-border/80 pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>{t.brand.copyright}</p>
          <p>
            {t.brand.officeHoursLabel}{" "}
            <span className="font-medium text-foreground">
              {t.brand.officeHoursValue}
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
