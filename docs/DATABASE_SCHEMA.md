# School Management — Database Schema Blueprint

> **Database:** PostgreSQL  
> **ORM:** Prisma ORM 7 (`prisma/schema.prisma`, generated client in `prisma/generated/client`)  
> **Migration Policy:** Additive, versioned Prisma migrations. Never reset or drop production/historical data.

---

## 1. Core Database Design Rules

1. **Permanent Student Identity:** Every student receives one permanent `Student` record with a unique `studentCode` (e.g., `SM-2026-0001`). Across years and promotions, `Student` stays the same; only `StudentEnrollment` adds a new row per `AcademicYear`.
2. **Historical Integrity (No Hard Deletes):**
   - Students completing school move to `status = GRADUATED` (or `TRANSFERRED` / `WITHDRAWN` / `INACTIVE`). All past enrollments, invoices, receipts, and results remain queryable.
   - Financial records (`FeeInvoice`, `Payment`, `Receipt`) are never hard-deleted; corrections use void/reversal status + audit log.
3. **Immutable Snapshots:**
   - `FeeInvoice` & `InvoiceItem` store the exact billed amount at generation time so future changes to `FeeStructure` never alter historical invoices.
   - `Result` stores computed totals, percentage, grade, and GPA at publishing time so future grading policy edits never alter past published marksheets.
4. **Incremental Rollout:** Models are added stage by stage through separate Prisma migrations—never all at once before a stage is approved.

---

## 2. Stage 1 — Authentication & Users (Implemented)

Already present in `prisma/schema.prisma` and prepared in `prisma/migrations/20261210000000_init_auth/`:

| Model / Enum | Purpose | Key Columns |
| :--- | :--- | :--- |
| `enum UserRole` | Enforces valid roles at DB level | `ADMIN`, `STAFF`, `GUARDIAN` |
| `User` (`user`) | Better Auth account identity | `id`, `name`, `email` (unique), `emailVerified`, `image`, `role` (default `GUARDIAN`), `banned`, `banReason`, `banExpires`, timestamps |
| `Session` (`session`) | DB-backed active sessions | `id`, `token` (unique), `userId`, `expiresAt`, `ipAddress`, `userAgent`, `impersonatedBy`, timestamps |
| `Account` (`account`) | Credential / password hashes | `id`, `accountId`, `providerId`, `userId`, `password`, tokens, timestamps |
| `Verification` (`verification`) | Email verification & password reset tokens | `id`, `identifier`, `value`, `expiresAt`, timestamps |

---

## 3. Stage 2 — School Settings & Academic Foundation (Planned Next)

| Model | Purpose | Key Columns & Constraints |
| :--- | :--- | :--- |
| `SchoolProfile` | Single-institution identity for receipts, ID cards, marksheets | `id`, `name`, `shortName`, `logoUrl`, `address`, `phone`, `email`, `website`, `establishedYear`, `currencyCode` (default `"BDT"`), `studentIdPrefix` (default `"SM"`) |
| `AcademicYear` | Yearly academic cycles (`2026`, `2027`, ...) | `id`, `name` (unique, e.g. `"2026"`), `startDate`, `endDate`, `isCurrent` (boolean), `isArchived` (boolean) |
| `SchoolClass` | Grade levels (`Class 1` .. `Class 5`, extensible to `Class 10+`) | `id`, `name` (unique, e.g. `"Class 1"`), `code` (unique, e.g. `"C1"`), `displayOrder` (int, for promotion ordering), `isActive` |
| `Section` | Class subdivisions (`A`, `B`, `C`) | `id`, `classId` -> `SchoolClass`, `name`, `isActive`; `@@unique([classId, name])` |
| `Subject` | Master subject catalog (`Bangla`, `English`, `Math`, ...) | `id`, `name`, `code` (unique), `isActive` |
| `ClassSubject` | Links subjects to a specific class with default full/pass marks | `id`, `classId` -> `SchoolClass`, `subjectId` -> `Subject`, `fullMarks` (default `100`), `passMarks` (default `33`), `isOptional`; `@@unique([classId, subjectId])` |
| `TeacherProfile` | Staff/Teacher metadata linked to a `User` (`role = TEACHER`) | `id`, `userId` (unique -> `User`), `employeeId` (unique), `phone`, `designation`, `qualification`, `joiningDate`, `isActive` |

> **v1 Simplification Note:** Teachers can access all active classes and their `ClassSubject` entries for marks entry without requiring per-teacher locking. A `TeacherAssignment` junction table can be added cleanly in a future migration without altering any Stage 2 tables.

---

## 4. Stage 3 — Students, Guardians, Enrollments, Admissions & Promotion (Implemented)

| Model / Enum | Purpose | Key Columns & Constraints |
| :--- | :--- | :--- |
| `enum StudentStatus` | Lifecycle state | `ACTIVE`, `INACTIVE`, `GRADUATED`, `TRANSFERRED`, `WITHDRAWN` |
| `enum EnrollmentStatus` | Per-year enrollment state | `ACTIVE`, `PROMOTED`, `GRADUATED`, `REPEATED`, `TRANSFERRED` |
| `enum ApplicationStatus` | Public online admission state | `PENDING`, `APPROVED`, `REJECTED` |
| `AdmissionApplication` | Staging queue for public `/admissions` applications (keeps permanent `SM-XXXX` Student IDs clean from fake/unapproved requests) | `id`, `applicationSerial` (serial), `applicationNo` (unique `APP-0001`), student + photoUrl + parent/guardian fields, `academicYearId`, `classId`, `status` (`ApplicationStatus`), `reviewNote`, `reviewedById`, `reviewedAt`, `approvedStudentId`, timestamps |
| `Student` | Permanent student profile | `id`, `studentSerial` (serial), `studentCode` (unique permanent ID, e.g. `SM-0001`), `fullName`, `photoUrl` (Cloudinary), `dateOfBirth`, `gender`, `bloodGroup`, `birthRegNo`, `religion`, `presentAddress`, `permanentAddress`, `previousSchool`, `admissionDate`, `status` (`StudentStatus`), father/mother info fields, timestamps |
| `Guardian` | Guardian contact profile (optionally linked to a `User` login) | `id`, `userId` (unique, nullable -> `User`), `fullName`, `phone`, `email`, `address`, `occupation`, timestamps |
| `GuardianStudent` | Many-to-many verified link between guardians & children | `id`, `guardianId` -> `Guardian`, `studentId` -> `Student`, `relationship` (e.g. `Father`, `Mother`, `Legal Guardian`), `isPrimary`; `@@unique([guardianId, studentId])` |
| `StudentEnrollment` | Yearly class/section/roll record (preserves full multi-year history) | `id`, `studentId` -> `Student`, `academicYearId` -> `AcademicYear`, `classId` -> `SchoolClass`, `sectionId` (nullable -> `Section`), `rollNumber` (int), `enrollmentDate`, `status` (`EnrollmentStatus`), `promotedFromId` (nullable self-ref); `@@unique([studentId, academicYearId])` |

### Promotion Lifecycle Example
- 2026: `Student(SM-2026-0001)` has `StudentEnrollment(2026, Class 1, Roll 1, status: PROMOTED)`.
- 2027: Same `Student(SM-2026-0001)` gets a new `StudentEnrollment(2027, Class 2, Roll 1, status: ACTIVE)`.
- After Class 5: `Student.status` -> `GRADUATED`, final enrollment -> `GRADUATED`. All history remains intact.

---

## 5. Stage 4 — Finance, Monthly Fees, Payments & Receipts (Planned)

| Model / Enum | Purpose | Key Columns & Constraints |
| :--- | :--- | :--- |
| `enum FeeFrequency` | Billing cadence | `MONTHLY`, `ONE_TIME`, `EXAM`, `ANNUAL`, `CUSTOM` |
| `enum InvoiceStatus` | Payment progress | `UNPAID`, `PARTIAL`, `PAID`, `VOID` |
| `enum PaymentMethod` | Manual recording label (no online gateway in v1) | `CASH`, `BANK_TRANSFER`, `BKASH`, `NAGAD`, `ROCKET`, `CHEQUE`, `OTHER` |
| `FeeCategory` | Configurable fee types (Monthly Tuition, Exam Fee, Transport, etc.) | `id`, `name` (unique), `code` (unique), `frequency` (`FeeFrequency`), `isActive` |
| `FeeStructure` | Class-wise fee amounts per academic year | `id`, `academicYearId`, `classId`, `feeCategoryId`, `amount` (`Decimal(10,2)`), `isMandatory`, `effectiveFrom`, `isActive`; `@@unique([academicYearId, classId, feeCategoryId])` |
| `FeeInvoice` | Student monthly/periodic bill | `id`, `invoiceNumber` (unique), `studentId`, `enrollmentId`, `academicYearId`, `billingYear` (int), `billingMonth` (int 1–12, nullable for non-monthly), `totalAmount`, `paidAmount`, `dueAmount`, `dueDate`, `status` (`InvoiceStatus`), `notes`, `createdById`; unique constraint prevents duplicate monthly invoices per student |
| `InvoiceItem` | Line items snapshotted onto an invoice | `id`, `invoiceId` -> `FeeInvoice`, `feeCategoryId`, `title` (snapshot), `amount` (`Decimal(10,2)`) |
| `Payment` | Manual payment transaction (supports partial payments) | `id`, `invoiceId` -> `FeeInvoice`, `studentId` -> `Student`, `amount` (`Decimal(10,2)`), `paymentDate`, `paymentMethod`, `referenceNote`, `collectedById` -> `User`, `isVoided` (default `false`), timestamps |
| `Receipt` | Printable official receipt per payment | `id`, `receiptNumber` (unique, e.g. `RCP-2026-00001`), `paymentId` (unique -> `Payment`), `issuedAt`, `issuedById` -> `User`, `snapshotJson` (immutable receipt details) |
| `ExpenseCategory` | School operational expense categories | `id`, `name` (unique), `isActive` |
| `Expense` | School operational expenses (kept strictly separate from student fees) | `id`, `title`, `categoryId`, `amount`, `expenseDate`, `paymentMethod`, `description`, `attachmentUrl`, `createdById` |

---

## 6. Stage 5 — Examinations, Marks Entry & Results (Planned)

| Model / Enum | Purpose | Key Columns & Constraints |
| :--- | :--- | :--- |
| `enum ResultStatus` | Central workflow state | `DRAFT`, `SUBMITTED`, `VERIFIED`, `PUBLISHED` |
| `Examination` | Exams per academic year (3–4 exams/year: 1st Term, 2nd Term, Half-Yearly, Annual) | `id`, `academicYearId`, `name`, `code`, `startDate`, `endDate`, `status` (`ResultStatus`), `publishedAt`, `publishedById`; `@@unique([academicYearId, name])` |
| `ExamSubject` | Subjects & marks configuration for a class in a specific exam | `id`, `examinationId`, `classId`, `subjectId`, `fullMarks`, `passMarks`; `@@unique([examinationId, classId, subjectId])` |
| `Mark` | Subject-wise student marks entered by Teacher or Admin | `id`, `examinationId`, `enrollmentId` -> `StudentEnrollment`, `studentId` -> `Student`, `examSubjectId` -> `ExamSubject`, `obtainedMarks` (`Decimal(5,2)`), `isAbsent` (boolean), `remarks`, `status` (`ResultStatus`), `enteredById` -> `User`, `verifiedById` -> `User?`, timestamps; `@@unique([examinationId, enrollmentId, examSubjectId])` |
| `GradingPolicy` | Configurable grading scale (A+, A, A-, B, C, D, F + GPA) | `id`, `name`, `minPercentage`, `maxPercentage`, `grade`, `gradePoint`, `isDefault` |
| `Result` | Centralized published result summary per student per exam (for Marksheet & Guardian portal) | `id`, `examinationId`, `enrollmentId`, `studentId`, `totalFullMarks`, `totalObtained`, `percentage`, `grade`, `gpa`, `meritPosition` (nullable), `status` (`ResultStatus`), `publishedAt`, `publishedById`, `subjectSnapshotJson`; `@@unique([examinationId, enrollmentId])` |

---

## 7. Stage 6 — Supporting & Future Modules (Deferred Until Core Works)

- `AuditLog`: Tracks sensitive changes (result publish/unpublish, payment voids, role changes, promotions).
- `Notice`: School announcements targeted by role/class/section.
- `Attendance`: Daily student attendance (when enabled in a later stage).
- `TeacherAssignment`: Granular teacher-to-class-subject restriction (optional future enhancement).

---

## 8. Entity Relationship Overview

```mermaid
erDiagram
    User ||--o{ Session : has
    User ||--o{ Account : has
    User ||--o| Guardian : links
    User ||--o| TeacherProfile : links

    AcademicYear ||--o{ StudentEnrollment : contains
    SchoolClass ||--o{ Section : has
    SchoolClass ||--o{ ClassSubject : offers
    Subject ||--o{ ClassSubject : mapped_in
    SchoolClass ||--o{ StudentEnrollment : enrolls

    Student ||--o{ StudentEnrollment : history
    Student ||--o{ GuardianStudent : linked_to
    Guardian ||--o{ GuardianStudent : manages

    StudentEnrollment ||--o{ FeeInvoice : billed
    FeeInvoice ||--o{ InvoiceItem : contains
    FeeInvoice ||--o{ Payment : receives
    Payment ||--|| Receipt : generates

    AcademicYear ||--o{ Examination : schedules
    Examination ||--o{ ExamSubject : defines
    StudentEnrollment ||--o{ Mark : scores
    ExamSubject ||--o{ Mark : graded_for
    StudentEnrollment ||--o{ Result : summarizes
```
