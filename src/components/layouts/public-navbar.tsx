"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { LanguageToggle } from "@/components/shared/language-toggle";
import { buttonVariants } from "@/components/ui/button";
import { getDashboardPathForRole } from "@/config/navigation";
import { useSession } from "@/lib/auth/auth-client";
import { isUserRole } from "@/lib/auth/roles";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";

function getAvatarLetter(name?: string | null, email?: string | null): string {
  const source = name?.trim() || email?.trim() || "U";
  return source.charAt(0).toUpperCase();
}

export function PublicNavbar() {
  const pathname = usePathname();
  const { data: session, isPending } = useSession();
  const { t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { label: t.nav.home, href: "/" },
    { label: t.nav.about, href: "/about" },
    { label: t.nav.academics, href: "/academics" },
    { label: t.nav.admissions, href: "/admissions" },
    { label: t.nav.notices, href: "/notices" },
    { label: t.nav.contact, href: "/contact" },
  ] as const;

  const user = session?.user;
  const userRole = (user as { role?: string } | undefined)?.role;
  const dashboardHref = getDashboardPathForRole(userRole);
  const roleLabel = isUserRole(userRole) ? t.roles[userRole] : t.roles.GUARDIAN;
  const avatarLetter = getAvatarLetter(user?.name, user?.email);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
      <div className="flex h-16 w-full items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:px-10 xl:px-14">
        <BrandLogo />

        {/* Desktop navigation */}
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-1 lg:flex"
        >
          {navItems.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href ||
                pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary-soft text-primary-soft-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop right actions: Language toggle + compact circular avatar OR auth links */}
        <div className="hidden items-center gap-3 lg:flex">
          <LanguageToggle />

          {isPending ? (
            <div className="size-9 animate-pulse rounded-full bg-muted" />
          ) : user ? (
            <Link
              href={dashboardHref}
              title={`${user.name || user.email} (${roleLabel}) — ${t.nav.openDashboard}`}
              aria-label={`${t.nav.openDashboard} (${roleLabel})`}
              className="flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-[#f9733a] to-[#e54d1a] text-sm font-bold text-white shadow-xs ring-2 ring-primary/15 transition-transform hover:scale-105 hover:ring-primary/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {avatarLetter}
            </Link>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {t.nav.signIn}
              </Link>
              <Link
                href="/register"
                className={cn(
                  buttonVariants({ variant: "default", size: "pill" }),
                )}
              >
                {t.nav.register}
              </Link>
            </div>
          )}
        </div>

        {/* Tablet & Mobile right actions */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2 lg:hidden">
          <LanguageToggle compact />

          {!isPending && user ? (
            <Link
              href={dashboardHref}
              title={`${user.name || user.email} (${roleLabel}) — ${t.nav.openDashboard}`}
              aria-label={`${t.nav.openDashboard} (${roleLabel})`}
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f9733a] to-[#e54d1a] text-xs font-bold text-white shadow-xs ring-2 ring-primary/15 sm:size-9 sm:text-sm"
            >
              {avatarLetter}
            </Link>
          ) : (
            <Link
              href="/login"
              className={cn(
                buttonVariants({ variant: "default", size: "pill" }),
                "h-8 shrink-0 px-3 text-xs whitespace-nowrap sm:h-9 sm:px-3.5",
              )}
            >
              {t.nav.signIn}
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? t.nav.closeMenu : t.nav.openMenu}
            aria-expanded={mobileMenuOpen}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-2xs transition-colors hover:bg-muted cursor-pointer sm:size-9"
          >
            {mobileMenuOpen ? (
              <X className="size-4" />
            ) : (
              <Menu className="size-4" />
            )}
          </button>
        </div>
      </div>

      {/* Responsive mobile drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-border bg-background lg:hidden">
          <div className="w-full space-y-1 px-4 py-4 sm:px-6">
            {navItems.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "block rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary-soft text-primary-soft-foreground"
                      : "text-foreground hover:bg-muted",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}

            <div className="mt-3 border-t border-border pt-3">
              {user ? (
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary-soft/50"
                >
                  <span className="flex items-center gap-2.5">
                    <span className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-[#f9733a] to-[#e54d1a] text-xs font-bold text-white">
                      {avatarLetter}
                    </span>
                    <span>
                      <span className="block leading-tight">
                        {user.name || user.email}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {roleLabel} • {t.nav.dashboard}
                      </span>
                    </span>
                  </span>
                  <LayoutDashboard className="size-4 text-primary" />
                </Link>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "pill" }),
                      "w-full",
                    )}
                  >
                    {t.nav.signIn}
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      buttonVariants({ variant: "default", size: "pill" }),
                      "w-full",
                    )}
                  >
                    {t.nav.register}
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
