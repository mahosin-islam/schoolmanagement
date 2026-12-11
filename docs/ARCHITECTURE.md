# School Management — System Architecture

> **Architecture Style:** Modular Monolith (Full-Stack Next.js App Router)  
> **Database:** PostgreSQL + Prisma ORM 7 (`@prisma/adapter-pg`)  
> **Authentication:** Better Auth (DB-backed sessions, RBAC, email verification, password reset)  
> **UI:** Tailwind CSS v4 + shadcn/ui + Lucide React

---

## 1. Architectural Principles

1. **Single Full-Stack Application:** Frontend UI, Server Actions, Route Handlers, business services, and database access all live inside one Next.js App Router codebase—no separate Express.js backend.
2. **Modular Feature Isolation:** Each business domain (`students`, `academics`, `finance`, `examinations`, etc.) lives in its own folder under `src/features/<module>/` so modules can evolve independently without breaking other parts of the app.
3. **Strict Layer Separation:**
   - **UI Components (`src/app/`, `src/components/`, `src/features/*/components/`):** Rendering, forms, and user interactions only. **No direct Prisma queries or business rules inside UI components.**
   - **Entrypoints (`actions.ts` / `src/app/api/`):** Authentication check (`requireAuth` / `requireRole`), Zod input validation, calling service layer, cache revalidation (`revalidatePath`), and returning typed results.
   - **Services (`services.ts` / `queries.ts`):** Core business logic, Prisma transactions, invariant enforcement, and audit logging.
   - **Database (`src/lib/db/prisma.ts`, `prisma/`):** Sole gateway to PostgreSQL via Prisma Client.
4. **Server-Side Security First:** Every Server Action, Route Handler, and protected page verifies session & role on the server (`src/lib/auth/guards.ts`). Hiding UI buttons is only UX—never security.
5. **Non-Destructive History:** Student profiles, past enrollments, payments, receipts, and published exam results are preserved across academic years. Students transition to `GRADUATED` / `TRANSFERRED` / `INACTIVE` rather than being deleted.
6. **Future Extensibility:** Designed for a single institution in v1, while clean boundaries and normalized tables allow adding attendance, teacher-subject locking, notices, or even multi-school support later without rewrites.

---

## 2. Directory Structure & Responsibility Map

```text
School Management/
├── public/
│   ├── images/                     # School logo, branding images, placeholders
│   ├── icons/                      # Static icons (favicon.svg)
│   └── uploads/                    # Local development uploads (student photos, receipts)
│
├── docs/                           # Living project documentation (Source of Truth)
│   ├── REQUIREMENTS.md             # Master PRD & business requirements
│   ├── ARCHITECTURE.md             # This file: system architecture & folder rules
│   ├── DATABASE_SCHEMA.md          # Planned & implemented Prisma models + relations
│   ├── AUTHENTICATION.md           # Better Auth, RBAC, guards & email guide
│   ├── API_DOCUMENTATION.md        # Server Actions & Route Handlers specification
│   └── PROJECT_STATUS.md           # Stage-by-stage progress tracker
│
├── prisma/
│   ├── schema.prisma               # Prisma schema (PostgreSQL)
│   ├── migrations/                 # Versioned SQL migrations
│   └── generated/                  # Generated Prisma Client (gitignored)
│
├── src/
│   ├── app/                        # Next.js App Router (routing & layouts only)
│   │   ├── (public)/               # Public website pages (/, /about, /contact)
│   │   ├── (auth)/                 # Auth pages (/login, /register, /forgot-password, /reset-password, /verify-email)
│   │   ├── (dashboard)/            # Role-protected dashboards (server-checked layouts)
│   │   │   ├── admin/              # ADMIN workspace
│   │   │   ├── accountant/         # ACCOUNTANT workspace
│   │   │   ├── teacher/            # TEACHER workspace
│   │   │   └── guardian/           # GUARDIAN workspace
│   │   ├── api/
│   │   │   └── auth/[...all]/      # Better Auth catch-all route handler
│   │   ├── icon.svg                # App Router favicon
│   │   ├── layout.tsx              # Root HTML layout & metadata
│   │   └── globals.css             # Tailwind CSS v4 & shadcn/ui design tokens
│   │
│   ├── components/                 # Reusable non-domain UI components
│   │   ├── ui/                     # shadcn/ui primitives (Button, Input, Dialog, Table, Card, etc.)
│   │   ├── shared/                 # App-wide shared components (DataTable, PageHeader, EmptyState, PrintButton)
│   │   └── layouts/                # Shell layouts (PublicNavbar, DashboardSidebar, Topbar, UserMenu)
│   │
│   ├── features/                   # Self-contained business modules
│   │   ├── auth/                   # Login, register, password reset, change password UI & actions
│   │   ├── academics/              # Academic years, classes, sections, subjects
│   │   ├── admissions/             # Student admission workflow & form
│   │   ├── students/               # Student profiles, permanent ID, enrollments, promotion, ID cards
│   │   ├── guardians/              # Guardian profiles & guardian-student links
│   │   ├── teachers/               # Teacher profiles & management
│   │   ├── finance/                # Fee categories, fee structures, invoices, manual payments, receipts, expenses
│   │   ├── examinations/           # Exams, marks entry (by Class + Student ID), verification, results, marksheets
│   │   ├── notices/                # Notices & announcements (later stage)
│   │   ├── reports/                # Academic & financial reports (later stage)
│   │   └── settings/               # School profile, grading policy, ID numbering rules
│   │
│   ├── lib/                        # Core infrastructure wrappers
│   │   ├── auth/                   # Better Auth server, client, roles, server guards
│   │   ├── db/                     # Prisma singleton + PostgreSQL pool adapter
│   │   ├── email/                  # Resend email delivery + transactional templates
│   │   └── utils.ts                # Shared helpers (`cn`, currency/date formatting)
│   │
│   ├── services/                   # Cross-cutting services (ID generator, PDF/print helpers, audit logger)
│   ├── actions/                    # Cross-cutting shared Server Actions & response helpers
│   ├── hooks/                      # Reusable React client hooks
│   ├── types/                      # Shared global TypeScript types (`ActionResult<T>`, pagination)
│   ├── config/                     # App navigation menus, role redirect maps, site metadata
│   └── constants/                  # Shared constants (months, grading presets, payment methods)
│
├── prisma.config.ts                # Prisma 7 CLI & datasource config
├── components.json                 # shadcn/ui Tailwind v4 config
├── next.config.ts                  # Next.js 16 Turbopack config
├── .env.example                    # Environment variable template
└── README.md
```

---

## 3. Convention Inside Every Feature Module (`src/features/<module>/`)

To keep large modules predictable and easy to navigate, every feature folder follows the same clean internal convention (only creating files when that module is implemented):

```text
src/features/<module>/
├── components/         # Feature-specific UI (forms, tables, dialogs, cards)
├── schemas.ts          # Zod validation schemas for inputs
├── queries.ts          # Read-only server queries (Prisma reads)
├── services.ts         # Write operations & business rules (Prisma transactions)
├── actions.ts          # Next.js Server Actions ("use server") — auth + validate + call service
└── types.ts            # Feature-specific TypeScript interfaces / DTOs
```

### How Top-Level Folders Differ From Feature Folders

| Top-Level Folder | What Belongs There |
| :--- | :--- |
| `src/features/<name>/` | All logic specific to a single business domain (e.g., student admission, fee payment, marks entry). |
| `src/services/` | Cross-module infrastructure services used by 2+ features (e.g., `id-generator.ts`, `audit-log.ts`, `pdf-generator.ts`). |
| `src/actions/` | Shared Server Action helpers (e.g., standardized `ActionResult<T>` error wrapper). |
| `src/components/shared/` | Reusable composite UI used across multiple dashboards (e.g., `StatCard`, `StatusBadge`, `ConfirmDialog`). |
| `src/config/` | Static application configuration (e.g., role-based sidebar links, default dashboard route per role). |

---

## 4. Request & Data Flow

```text
Browser / Client Component
   │
   ├── Read (SSR):  Server Component (src/app/...)
   │                   └── requireRole(...) -> feature/queries.ts -> prisma -> PostgreSQL
   │
   ├── Write:       Server Action (feature/actions.ts)
   │                   └── requireRole(...) -> Zod validate -> feature/services.ts (prisma.$transaction) -> revalidatePath()
   │
   └── HTTP API:    Route Handler (src/app/api/...)
                       ├── /api/auth/[...all]  -> Better Auth handler
                       └── Printable/Export    -> requireRole(...) -> PDF / CSV response
```

---

## 5. Role-Based Routing & Access Model

| Role | Dashboard Route | Core Responsibilities (v1) |
| :--- | :--- | :--- |
| `ADMIN` | `/admin` | Full system control: school settings, academic years, classes/subjects, admissions, students, promotion, ID cards, staff/teacher accounts, fee setup, payment/expense oversight, marks verification, result publishing, marksheets. |
| `ACCOUNTANT` | `/accountant` | Fee collection (manual payment entry), partial payments, receipt generation & re-printing, due tracking, payment history, and authorized expense entry. |
| `TEACHER` | `/teacher` | View classes/subjects/students, search students by Class + Student ID/Roll, enter & submit subject marks for examinations (cannot publish results or access finance). |
| `GUARDIAN` | `/guardian` | Publicly registered default role; view linked children's profiles, ID cards, enrollment history, fee status, payment history/receipts, and **published** exam results/marksheets (read-only). |

### Automatic Post-Login Redirect
- Login requires only **Email + Password** (no role dropdown).
- After login, the server inspects `session.user.role` and routes to `/admin`, `/accountant`, `/teacher`, or `/guardian`.
- Each dashboard layout (`src/app/(dashboard)/<role>/layout.tsx`) enforces `requireRole([...])` on the server so unauthorized URL access is always blocked.
