"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Award,
  BookOpen,
  ClipboardEdit,
  FileText,
  Globe,
  GraduationCap,
  IdCard,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Receipt,
  Settings,
  ShieldCheck,
  UserPlus,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { LanguageToggle } from "@/components/shared/language-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getDashboardPathForRole } from "@/config/navigation";
import { signOut } from "@/lib/auth/auth-client";
import type { UserRole } from "@/lib/auth/roles";
import type { Dictionary } from "@/lib/i18n";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";

interface DashboardShellProps {
  role: UserRole;
  userName: string;
  userEmail: string;
  hasLinkedChildren?: boolean;
  unreadMessagesCount?: number;
  children: React.ReactNode;
}

interface SidebarNavItem {
  labelKey: keyof Dictionary["sidebar"];
  href: string;
  icon: LucideIcon;
  exact?: boolean;
  showUnreadBadge?: boolean;
}

const ROLE_SIDEBAR_ITEMS: Record<UserRole, readonly SidebarNavItem[]> = {
  ADMIN: [
    { labelKey: "overview", href: "/admin", icon: LayoutDashboard, exact: true },
    { labelKey: "students", href: "/admin/students", icon: GraduationCap, exact: true },
    { labelKey: "admissionRequests", href: "/admin/admissions", icon: Inbox },
    { labelKey: "admission", href: "/admin/students/new", icon: UserPlus },
    { labelKey: "idCards", href: "/admin/students/id-cards", icon: IdCard },
    { labelKey: "promotion", href: "/admin/students/promote", icon: ArrowUpRight },
    { labelKey: "academics", href: "/admin/academics", icon: BookOpen },
    { labelKey: "staffUsers", href: "/admin/users", icon: ShieldCheck },
    { labelKey: "finance", href: "/admin/finance", icon: Wallet },
    { labelKey: "results", href: "/admin/results", icon: Award },
    { labelKey: "settings", href: "/admin/settings", icon: Settings },
  ],
  STAFF: [
    { labelKey: "overview", href: "/staff", icon: LayoutDashboard, exact: true },
    { labelKey: "students", href: "/staff/students", icon: Users },
    { labelKey: "marksEntry", href: "/staff/marks", icon: ClipboardEdit },
    { labelKey: "collectFee", href: "/staff/collect", icon: Wallet },
    { labelKey: "invoices", href: "/staff/invoices", icon: FileText },
    { labelKey: "receipts", href: "/staff/receipts", icon: Receipt },
    { labelKey: "expenses", href: "/staff/expenses", icon: BookOpen },
    { labelKey: "messages", href: "/staff/messages", icon: MessageSquare, showUnreadBadge: true },
  ],
  GUARDIAN: [
    { labelKey: "overview", href: "/guardian", icon: LayoutDashboard, exact: true },
    { labelKey: "myChildren", href: "/guardian/children", icon: GraduationCap },
    { labelKey: "feesReceipts", href: "/guardian/fees", icon: Receipt },
    { labelKey: "publishedResults", href: "/guardian/results", icon: Award },
    { labelKey: "messages", href: "/guardian/messages", icon: MessageSquare, showUnreadBadge: true },
  ],
};

const UNLINKED_GUARDIAN_SIDEBAR_ITEMS: readonly SidebarNavItem[] = [
  { labelKey: "overview", href: "/guardian", icon: LayoutDashboard, exact: true },
  { labelKey: "applyAdmission", href: "/admissions", icon: UserPlus },
];

function getAvatarLetter(name: string, email: string): string {
  const source = name.trim() || email.trim() || "U";
  return source.charAt(0).toUpperCase();
}

export function DashboardShell({
  role,
  userName,
  userEmail,
  hasLinkedChildren,
  unreadMessagesCount = 0,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const basePath = getDashboardPathForRole(role);
  const roleLabel = t.roles[role];
  const avatarLetter = getAvatarLetter(userName, userEmail);
  const navItems =
    role === "GUARDIAN" && hasLinkedChildren === false
      ? UNLINKED_GUARDIAN_SIDEBAR_ITEMS
      : ROLE_SIDEBAR_ITEMS[role];

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
        <BrandLogo href={basePath} />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label={t.nav.closeMenu}
          className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden cursor-pointer"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <div className="mb-4 px-2">
          <Badge>{roleLabel}</Badge>
        </div>

        <p className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {t.dashboard.navigation}
        </p>

        <nav aria-label="Dashboard navigation" className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="size-4 shrink-0" />
                  <span className="truncate">{t.sidebar[item.labelKey]}</span>
                </span>
                {item.showUnreadBadge && unreadMessagesCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-semibold leading-none text-white shadow-xs">
                    <span className="size-1.5 rounded-full bg-white animate-pulse" />
                    {unreadMessagesCount > 99 ? "99+" : unreadMessagesCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-sidebar-border p-3">
        <div className="flex items-center gap-2.5 rounded-xl border border-border/80 bg-background p-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f9733a] to-[#e54d1a] text-xs font-bold text-white">
            {avatarLetter}
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-xs font-semibold text-foreground">
              {userName || "User"}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              {userEmail}
            </p>
          </div>
        </div>

        <Link
          href="/"
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <Globe className="size-3.5 shrink-0" />
          <span>{t.dashboard.backToWebsite}</span>
        </Link>

        <Button
          variant="outline"
          size="sm"
          onClick={handleSignOut}
          disabled={signingOut}
          className="w-full justify-start rounded-xl text-destructive hover:bg-destructive/5 hover:text-destructive"
        >
          <LogOut className="size-3.5 shrink-0" />
          <span>{signingOut ? t.dashboard.signingOut : t.dashboard.signOut}</span>
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-surface print:block print:bg-white">
      <aside className="hidden w-64 shrink-0 border-r border-sidebar-border lg:sticky lg:top-0 lg:block lg:h-screen print:hidden">
        {sidebarContent}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden print:hidden">
          <button
            type="button"
            aria-label={t.nav.closeMenu}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-foreground/25 backdrop-blur-xs"
          />
          <aside className="relative z-10 h-full w-72 max-w-[82vw] border-r border-sidebar-border bg-sidebar shadow-lg">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between gap-3 border-b border-border bg-background px-4 sm:px-6 lg:px-8 print:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label={t.nav.openMenu}
              className="relative inline-flex size-9 items-center justify-center rounded-full border border-border bg-background text-foreground hover:bg-muted lg:hidden cursor-pointer"
            >
              <Menu className="size-4.5" />
              {unreadMessagesCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex size-3 rounded-full bg-red-500 ring-2 ring-background" />
              )}
            </button>
            <span className="text-sm font-medium text-foreground sm:text-base">
              {roleLabel}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <LanguageToggle />
            <span
              title={`${userName || userEmail} (${roleLabel})`}
              className="flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-[#f9733a] to-[#e54d1a] text-sm font-bold text-white shadow-xs"
            >
              {avatarLetter}
            </span>
          </div>
        </header>

        <main className="animate-in fade-in w-full flex-1 px-4 py-6 duration-200 sm:px-6 lg:px-8 xl:px-10 print:p-0">
          {children}
        </main>
      </div>
    </div>
  );
}
