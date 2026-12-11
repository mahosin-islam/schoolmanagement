# School Management — API & Server Actions Specification

> **Convention:**
> - **Better Auth & File/Print Exports** use Next.js Route Handlers (`src/app/api/...`).
> - **Domain Mutations** (create/update/promote/collect/verify/publish) use Next.js Server Actions inside `src/features/<module>/actions.ts`.
> - **Server Reads** use direct server queries (`src/features/<module>/queries.ts`) called from Server Components or guarded Route Handlers.
> - **Every** endpoint and Server Action validates session + role on the server using `src/lib/auth/guards.ts`.

---

## 1. Standard Server Action Response Contract

All feature Server Actions return a consistent typed envelope (`src/types/action.ts`):

```ts
export type ActionResult<T = void> =
  | { success: true; data: T; message?: string }
  | {
      success: false;
      error: string;
      code?: "UNAUTHORIZED" | "FORBIDDEN" | "VALIDATION_ERROR" | "CONFLICT" | "NOT_FOUND" | "INTERNAL_ERROR";
      fieldErrors?: Record<string, string[]>;
    };
```

---

## 2. Implemented Endpoints (Stage 1)

### Authentication Route Handler (`/api/auth/[...all]`)
Implemented in `src/app/api/auth/[...all]/route.ts` via Better Auth `toNextJsHandler(auth)`.

| Endpoint | Method | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `/api/auth/sign-up/email` | `POST` | Public | Registers a new account; strictly assigns `GUARDIAN` role (`input: false`) and triggers verification email |
| `/api/auth/sign-in/email` | `POST` | Public | Email + password login (requires verified email) |
| `/api/auth/sign-out` | `POST` | Authenticated | Logs out and revokes current DB session |
| `/api/auth/get-session` | `GET` | Authenticated | Returns current DB-backed session and user role |
| `/api/auth/verify-email` | `GET` | Public (token) | Verifies user email address |
| `/api/auth/send-verification-email` | `POST` | Public | Resends email verification link |
| `/api/auth/request-password-reset` | `POST` | Public | Sends password reset link via email |
| `/api/auth/reset-password` | `POST` | Public (token) | Resets password and revokes all existing sessions |
| `/api/auth/change-password` | `POST` | Authenticated | Changes password for signed-in user |
| `/api/auth/revoke-session` | `POST` | Authenticated | Revokes a single active session |
| `/api/auth/revoke-other-sessions` | `POST` | Authenticated | Logs out all other devices |
| `/api/auth/admin/create-user` | `POST` | `ADMIN` only | Creates `ADMIN`, `ACCOUNTANT`, `TEACHER`, or `GUARDIAN` accounts |
| `/api/auth/admin/revoke-user-sessions` | `POST` | `ADMIN` only | Revokes all active sessions for a user |

---

## 3. Planned Feature Server Actions & Routes (Stage 2–5)

### Stage 1B — Auth UI & Role Navigation (`src/features/auth/`)
| Action / Route | Access | Description |
| :--- | :--- | :--- |
| `getPostLoginRedirect()` | Authenticated | Returns `/admin`, `/accountant`, `/teacher`, or `/guardian` based on `session.user.role` |
| `createStaffAccountAction` | `ADMIN` | Server Action wrapping `createPrivilegedUser()` for creating Accountant/Teacher/Admin accounts |

### Stage 2 — Settings & Academics (`src/features/settings/`, `src/features/academics/`, `src/features/teachers/`)
| Action | Allowed Roles | Description |
| :--- | :--- | :--- |
| `updateSchoolProfileAction` | `ADMIN` | Save school name, logo, address, phone, ID prefix |
| `createAcademicYearAction` / `setCurrentAcademicYearAction` | `ADMIN` | Create academic year (e.g. 2026) and mark active year |
| `createClassAction` / `updateClassAction` | `ADMIN` | Create/manage classes (`Class 1` .. `Class 5+`) |
| `createSectionAction` | `ADMIN` | Create sections (`A`, `B`, ...) under a class |
| `createSubjectAction` / `assignSubjectToClassAction` | `ADMIN` | Create subjects and map to classes with full/pass marks |
| `createTeacherAction` / `toggleTeacherStatusAction` | `ADMIN` | Create Teacher user + `TeacherProfile` |

### Stage 3 — Admissions, Students, Guardians & Promotion (`src/features/admissions/`, `src/features/students/`, `src/features/guardians/`)
| Action / Query | Allowed Roles | Description |
| :--- | :--- | :--- |
| `admitStudentAction` | `ADMIN` | Transactional admission: generates permanent `studentCode`, creates `Student`, `Guardian` + `GuardianStudent`, and initial `StudentEnrollment` |
| `updateStudentAction` / `updateStudentStatusAction` | `ADMIN` | Edit student profile or change status (`ACTIVE`, `GRADUATED`, `TRANSFERRED`, `INACTIVE`) — never hard deletes |
| `linkGuardianToStudentAction` | `ADMIN` | Connects a Guardian account (`GUARDIAN` user) to one or more students |
| `promoteStudentsAction` | `ADMIN` | Bulk-promotes selected students to next `AcademicYear` + `SchoolClass` + `Section` + new `rollNumber` while preserving old enrollments |
| `getStudentHistoryQuery` | `ADMIN`, `ACCOUNTANT`, `TEACHER`, `GUARDIAN` (linked child only) | Returns student profile + full year-by-year enrollments, payments, and published results |
| `GET /api/students/[id]/id-card` (or print view) | `ADMIN`, `GUARDIAN` (linked child only) | Printable Student ID Card view/PDF |

### Stage 4 — Finance, Monthly Fees & Receipts (`src/features/finance/`)
| Action / Query | Allowed Roles | Description |
| :--- | :--- | :--- |
| `createFeeCategoryAction` / `toggleFeeCategoryAction` | `ADMIN` | Manage configurable fee types (Monthly Tuition, Exam Fee, etc.) |
| `upsertFeeStructureAction` | `ADMIN` | Configure class-wise fee amounts per academic year |
| `generateMonthlyInvoicesAction` | `ADMIN`, `ACCOUNTANT` | Generates non-duplicate monthly `FeeInvoice` + `InvoiceItem` rows for active students in a class/month |
| `collectPaymentAction` | `ADMIN`, `ACCOUNTANT` | Records manual payment (full or partial), updates invoice `paidAmount`/`dueAmount`/`status`, and creates immutable `Receipt` with unique `receiptNumber` |
| `voidPaymentAction` | `ADMIN` | Voids an erroneous payment with audit trail (never deletes) |
| `createExpenseAction` | `ADMIN`, `ACCOUNTANT` | Records operational school expenses (separate from student fees) |
| `getStudentPaymentHistoryQuery` | `ADMIN`, `ACCOUNTANT`, `GUARDIAN` (linked child only) | Year-by-year & month-by-month fee invoices, payments, dues, and receipts |
| `GET /api/receipts/[receiptNumber]` (or print view) | `ADMIN`, `ACCOUNTANT`, `GUARDIAN` (linked child only) | Printable Payment Receipt |

### Stage 5 — Examinations, Marks Entry & Results (`src/features/examinations/`)
| Action / Query | Allowed Roles | Description |
| :--- | :--- | :--- |
| `createExaminationAction` | `ADMIN` | Creates an exam (e.g., First Term, Half-Yearly, Annual) for an Academic Year and configures `ExamSubject` entries |
| `searchStudentForMarksQuery` | `ADMIN`, `TEACHER` | Searches enrolled students by `AcademicYear` + `Class` + `studentCode` or `rollNumber` |
| `saveMarksAction` / `submitMarksAction` | `ADMIN`, `TEACHER` | Enters subject marks for a student/exam (`DRAFT` -> `SUBMITTED`) |
| `verifyMarksAction` | `ADMIN` | Reviews and marks submitted marks as `VERIFIED` (with optional admin correction) |
| `publishExamResultsAction` | `ADMIN` | Computes totals, percentage, grade, GPA, optional merit position, writes immutable `Result` snapshots, sets status `PUBLISHED` |
| `getPublishedResultsQuery` | `ADMIN`, `TEACHER`, `GUARDIAN` (linked child only, `PUBLISHED` only) | Views published results & year-by-year marksheet history |
| `GET /api/results/[resultId]/marksheet` (or print view) | `ADMIN`, `GUARDIAN` (linked child only, `PUBLISHED` only) | Printable / PDF Marksheet |

---

## 4. Role Authorization Matrix Summary

| Capability | `ADMIN` | `ACCOUNTANT` | `TEACHER` | `GUARDIAN` |
| :--- | :---: | :---: | :---: | :---: |
| Manage School Settings, Years, Classes, Subjects | Yes | No | No | No |
| Create Staff / Teacher / Admin Accounts | Yes | No | No | No |
| Student Admission, Edit, Promotion, Graduating | Yes | View Only | View Only | Linked Child Only (Read) |
| Fee Setup & Fee Structure | Yes | View Only | No | No |
| Monthly Invoice Generation & Payment Collection | Yes | Yes | No | No |
| View & Print Payment Receipts / Fee History | Yes | Yes | No | Linked Child Only (Read) |
| School Expenses | Yes | Authorized Only | No | No |
| Enter & Submit Exam Marks (by Class + Student ID) | Yes | No | Yes | No |
| Verify & Publish Results / Generate Marksheets | Yes | No | No | Linked Child Only (Published) |
