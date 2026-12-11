import { ensureDefaultAcademics } from "@/features/academics/queries";
import { getSchoolProfileInfo } from "@/features/students/queries";
import { cachedQuery } from "@/lib/cache/query-cache";
import { prisma } from "@/lib/db/prisma";
import type { ReceiptSnapshotData } from "./constants";

let financeEnsured = false;
let financeEnsurePromise: Promise<void> | null = null;

const DEFAULT_FEE_CATEGORIES = [
  { name: "Monthly Tuition Fee", code: "TUITION", frequency: "MONTHLY" as const },
  { name: "Electricity & Utility Fee", code: "UTILITY", frequency: "MONTHLY" as const },
  { name: "Examination Fee", code: "EXAM", frequency: "EXAM" as const },
  { name: "Development & Library Fee", code: "DEVLIB", frequency: "ANNUAL" as const },
];

const DEFAULT_EXPENSE_CATEGORIES = [
  "Electricity & Utility",
  "Stationery & Printing",
  "Campus Maintenance",
  "Office Supplies",
  "Refreshments & Hospitality",
  "Miscellaneous",
];

/**
 * Ensures the 4 core permanent fee categories, starter class-wise fee structures,
 * and default expense categories exist so Finance modules work immediately out of the box.
 */
export async function ensureDefaultFinanceSetup(): Promise<void> {
  if (financeEnsured) return;
  if (financeEnsurePromise) return financeEnsurePromise;

  financeEnsurePromise = (async () => {
    await ensureDefaultAcademics();

    // Ensure all 4 permanent fee categories exist (safe & idempotent via upsert).
    for (const cat of DEFAULT_FEE_CATEGORIES) {
      await prisma.feeCategory.upsert({
        where: { code: cat.code },
        update: {},
        create: cat,
      });
    }

    const expenseCatCount = await prisma.expenseCategory.count();
    if (expenseCatCount === 0) {
      for (const name of DEFAULT_EXPENSE_CATEGORIES) {
        await prisma.expenseCategory.upsert({
          where: { name },
          update: {},
          create: { name },
        });
      }
    }

    const [currentYear, categories, classes] = await Promise.all([
      prisma.academicYear.findFirst({
        where: { isCurrent: true },
        select: { id: true },
      }),
      prisma.feeCategory.findMany({
        where: { code: { in: ["TUITION", "UTILITY", "EXAM", "DEVLIB"] } },
        select: { id: true, code: true },
      }),
      prisma.schoolClass.findMany({
        where: { isActive: true },
        orderBy: { displayOrder: "asc" },
        select: { id: true, displayOrder: true },
      }),
    ]);

    if (currentYear && categories.length > 0 && classes.length > 0) {
      const existingCount = await prisma.feeStructure.count({
        where: { academicYearId: currentYear.id },
      });

      if (existingCount < classes.length * categories.length) {
        const rows = classes.flatMap((cls) =>
          categories.map((cat) => {
            let amount = 100;
            if (cat.code === "TUITION") amount = 700 + cls.displayOrder * 100;
            else if (cat.code === "UTILITY") amount = 100;
            else if (cat.code === "EXAM") amount = 300;
            else if (cat.code === "DEVLIB") amount = 150;

            return {
              academicYearId: currentYear.id,
              classId: cls.id,
              feeCategoryId: cat.id,
              amount,
              isMandatory: cat.code === "TUITION",
              isActive: true,
            };
          }),
        );

        await prisma.feeStructure.createMany({
          data: rows,
          skipDuplicates: true,
        });
      }
    }

    financeEnsured = true;
  })().finally(() => {
    financeEnsurePromise = null;
  });

  return financeEnsurePromise;
}

export async function getFeeSetupOverview() {
  return cachedQuery(
    "finance:fee-setup",
    ["finance", "academics"],
    async () => {
      await ensureDefaultFinanceSetup();

      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      const [
        years,
        classes,
        categories,
        structures,
        monthPayments,
        dueAgg,
        monthExpenses,
      ] = await Promise.all([
        prisma.academicYear.findMany({
          where: { isArchived: false },
          orderBy: [{ isCurrent: "desc" }, { name: "desc" }],
          select: { id: true, name: true, isCurrent: true },
        }),
        prisma.schoolClass.findMany({
          where: { isActive: true },
          orderBy: { displayOrder: "asc" },
          select: { id: true, name: true, displayOrder: true },
        }),
        prisma.feeCategory.findMany({
          where: { isActive: true },
          orderBy: { name: "asc" },
          select: { id: true, name: true, code: true, frequency: true },
        }),
        prisma.feeStructure.findMany({
          where: { isActive: true },
          orderBy: [
            { class: { displayOrder: "asc" } },
            { feeCategory: { name: "asc" } },
          ],
          include: {
            academicYear: { select: { id: true, name: true } },
            class: { select: { id: true, name: true } },
            feeCategory: { select: { id: true, name: true, frequency: true } },
          },
        }),
        prisma.payment.aggregate({
          where: { isVoided: false, paymentDate: { gte: startOfMonth } },
          _sum: { amount: true },
        }),
        prisma.feeInvoice.aggregate({
          where: { status: { in: ["UNPAID", "PARTIAL"] } },
          _sum: { dueAmount: true },
          _count: { _all: true },
        }),
        prisma.expense.aggregate({
          where: { expenseDate: { gte: startOfMonth } },
          _sum: { amount: true },
        }),
      ]);

      return {
        years,
        classes,
        categories,
        structures: structures.map((s) => ({
          id: s.id,
          academicYearId: s.academicYearId,
          classId: s.classId,
          feeCategoryId: s.feeCategoryId,
          amount: Number(s.amount),
          isMandatory: s.isMandatory,
          academicYear: s.academicYear,
          class: s.class,
          feeCategory: s.feeCategory,
        })),
        stats: {
          monthCollected: Number(monthPayments._sum.amount ?? 0),
          totalDue: Number(dueAgg._sum.dueAmount ?? 0),
          unpaidInvoiceCount: dueAgg._count._all,
          monthExpenses: Number(monthExpenses._sum.amount ?? 0),
        },
      };
    },
  );
}

export async function getStaffDashboardOverview() {
  return cachedQuery(
    "finance:staff-overview",
    ["finance", "students", "examinations"],
    async () => {
      await ensureDefaultFinanceSetup();

      const now = new Date();
      const startOfToday = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
      );
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      const [
        activeStudents,
        todayPayments,
        monthPayments,
        dueAgg,
        monthExpenses,
        activeExams,
        recentReceipts,
      ] = await Promise.all([
        prisma.student.count({ where: { status: "ACTIVE" } }),
        prisma.payment.aggregate({
          where: { isVoided: false, paymentDate: { gte: startOfToday } },
          _sum: { amount: true },
          _count: { _all: true },
        }),
        prisma.payment.aggregate({
          where: { isVoided: false, paymentDate: { gte: startOfMonth } },
          _sum: { amount: true },
        }),
        prisma.feeInvoice.aggregate({
          where: { status: { in: ["UNPAID", "PARTIAL"] } },
          _sum: { dueAmount: true },
          _count: { _all: true },
        }),
        prisma.expense.aggregate({
          where: { expenseDate: { gte: startOfMonth } },
          _sum: { amount: true },
        }),
        prisma.examination.count({
          where: { status: { in: ["ACTIVE", "PUBLISHED"] } },
        }),
        prisma.receipt.findMany({
          take: 6,
          orderBy: { issuedAt: "desc" },
          include: {
            payment: {
              select: {
                amount: true,
                paymentMethod: true,
                student: { select: { studentCode: true, fullName: true } },
                invoice: { select: { title: true } },
              },
            },
          },
        }),
      ]);

      return {
        activeStudents,
        todayCollection: Number(todayPayments._sum.amount ?? 0),
        todayReceiptCount: todayPayments._count._all,
        monthCollection: Number(monthPayments._sum.amount ?? 0),
        totalDue: Number(dueAgg._sum.dueAmount ?? 0),
        unpaidInvoiceCount: dueAgg._count._all,
        monthExpenses: Number(monthExpenses._sum.amount ?? 0),
        activeExams,
        recentReceipts: recentReceipts.map((r) => ({
          id: r.id,
          receiptNumber: r.receiptNumber,
          issuedAt: r.issuedAt,
          amount: Number(r.payment.amount),
          paymentMethod: r.payment.paymentMethod,
          studentCode: r.payment.student.studentCode,
          studentName: r.payment.student.fullName,
          invoiceTitle: r.payment.invoice.title,
        })),
      };
    },
  );
}

/**
 * Student-grouped fee ledger for `/staff/invoices`:
 * Returns 1 clean entry per student with all their monthly/custom bills, paid/due counts, and items.
 */
export async function getInvoicesForManagement() {
  return cachedQuery(
    "finance:invoices-ledger",
    ["finance", "students", "academics"],
    async () => {
      await ensureDefaultFinanceSetup();

      const [schoolProfile, years, classes, students] = await Promise.all([
        getSchoolProfileInfo(),
        prisma.academicYear.findMany({
          where: { isArchived: false },
          orderBy: [{ isCurrent: "desc" }, { name: "desc" }],
          select: { id: true, name: true, isCurrent: true },
        }),
        prisma.schoolClass.findMany({
          where: { isActive: true },
          orderBy: { displayOrder: "asc" },
          select: { id: true, name: true },
        }),
        prisma.student.findMany({
          where: { status: "ACTIVE" },
          orderBy: [{ studentSerial: "asc" }],
          include: {
            enrollments: {
              orderBy: { academicYear: { name: "desc" } },
              take: 1,
              include: {
                class: { select: { id: true, name: true } },
                academicYear: { select: { id: true, name: true } },
              },
            },
            feeInvoices: {
              orderBy: [
                { billingYear: "desc" },
                { billingMonth: "asc" },
                { createdAt: "desc" },
              ],
              include: {
                items: { select: { id: true, title: true, amount: true } },
                payments: {
                  where: { isVoided: false },
                  orderBy: { paymentDate: "desc" },
                  take: 1,
                  include: {
                    receipt: {
                      select: { snapshotJson: true, receiptNumber: true },
                    },
                  },
                },
              },
            },
          },
        }),
      ]);

      return {
        schoolProfile,
        years,
        classes,
        studentLedgers: students.map((st) => {
          const latest = st.enrollments[0] ?? null;
          const invoices = st.feeInvoices.map((inv) => ({
            id: inv.id,
            invoiceNumber: inv.invoiceNumber,
            title: inv.title,
            academicYearId: inv.academicYearId,
            billingYear: inv.billingYear,
            billingMonth: inv.billingMonth,
            totalAmount: Number(inv.totalAmount),
            paidAmount: Number(inv.paidAmount),
            dueAmount: Number(inv.dueAmount),
            status: inv.status,
            items: inv.items.map((item) => ({
              id: item.id,
              title: item.title,
              amount: Number(item.amount),
            })),
            latestReceipt: inv.payments[0]?.receipt
              ? (inv.payments[0].receipt
                  .snapshotJson as unknown as ReceiptSnapshotData)
              : null,
          }));

          return {
            id: st.id,
            studentCode: st.studentCode,
            fullName: st.fullName,
            photoUrl: st.photoUrl,
            classId: latest?.class.id ?? "",
            className: latest?.class.name ?? "—",
            rollNumber: latest?.rollNumber ?? 0,
            academicYearId: latest?.academicYear.id ?? "",
            academicYearName: latest?.academicYear.name ?? "—",
            invoices,
          };
        }),
      };
    },
  );
}

/**
 * Full 12-month Fee Collection Desk data for `/staff/collect`.
 */
export async function getCollectFeeWorkspaceData() {
  return cachedQuery(
    "finance:collect-workspace",
    ["finance", "students", "academics"],
    async () => {
      await ensureDefaultFinanceSetup();

      const [schoolProfile, years, classes, categories, structures, students] =
        await Promise.all([
          getSchoolProfileInfo(),
          prisma.academicYear.findMany({
            where: { isArchived: false },
            orderBy: [{ isCurrent: "desc" }, { name: "desc" }],
            select: { id: true, name: true, isCurrent: true },
          }),
          prisma.schoolClass.findMany({
            where: { isActive: true },
            orderBy: { displayOrder: "asc" },
            select: { id: true, name: true },
          }),
          prisma.feeCategory.findMany({
            where: { isActive: true },
            orderBy: { createdAt: "asc" },
            select: { id: true, name: true, code: true, frequency: true },
          }),
          prisma.feeStructure.findMany({
            where: { isActive: true },
            select: {
              academicYearId: true,
              classId: true,
              feeCategoryId: true,
              amount: true,
              isMandatory: true,
            },
          }),
          prisma.student.findMany({
            where: { status: "ACTIVE" },
            orderBy: { studentSerial: "asc" },
            include: {
              enrollments: {
                orderBy: { academicYear: { name: "desc" } },
                take: 1,
                include: {
                  class: { select: { id: true, name: true } },
                  academicYear: { select: { id: true, name: true } },
                },
              },
              feeInvoices: {
                orderBy: [
                  { billingYear: "desc" },
                  { billingMonth: "asc" },
                  { createdAt: "desc" },
                ],
                include: {
                  items: { select: { id: true, title: true, amount: true } },
                  payments: {
                    where: { isVoided: false },
                    orderBy: { paymentDate: "desc" },
                    take: 1,
                    include: {
                      receipt: {
                        select: { snapshotJson: true, receiptNumber: true },
                      },
                    },
                  },
                },
              },
            },
          }),
        ]);

      return {
        schoolProfile,
        years,
        classes,
        categories,
        feeStructures: structures.map((s) => ({
          academicYearId: s.academicYearId,
          classId: s.classId,
          feeCategoryId: s.feeCategoryId,
          amount: Number(s.amount),
          isMandatory: s.isMandatory,
        })),
        students: students.map((st) => {
          const latest = st.enrollments[0] ?? null;
          return {
            id: st.id,
            studentCode: st.studentCode,
            fullName: st.fullName,
            photoUrl: st.photoUrl,
            enrollment: latest
              ? {
                  id: latest.id,
                  rollNumber: latest.rollNumber,
                  classId: latest.class.id,
                  className: latest.class.name,
                  academicYearId: latest.academicYear.id,
                  academicYearName: latest.academicYear.name,
                }
              : null,
            invoices: st.feeInvoices.map((inv) => ({
              id: inv.id,
              invoiceNumber: inv.invoiceNumber,
              title: inv.title,
              billingYear: inv.billingYear,
              billingMonth: inv.billingMonth,
              totalAmount: Number(inv.totalAmount),
              paidAmount: Number(inv.paidAmount),
              dueAmount: Number(inv.dueAmount),
              status: inv.status,
              items: inv.items.map((item) => ({
                id: item.id,
                title: item.title,
                amount: Number(item.amount),
              })),
              latestReceipt: inv.payments[0]?.receipt
                ? (inv.payments[0].receipt
                    .snapshotJson as unknown as ReceiptSnapshotData)
                : null,
            })),
          };
        }),
      };
    },
  );
}

export async function getReceiptsHistory() {
  return cachedQuery(
    "finance:receipts-history",
    ["finance", "students"],
    async () => {
      await ensureDefaultFinanceSetup();

      const [schoolProfile, receipts] = await Promise.all([
        getSchoolProfileInfo(),
        prisma.receipt.findMany({
          orderBy: { issuedAt: "desc" },
          include: {
            payment: {
              include: {
                student: {
                  select: { id: true, studentCode: true, fullName: true },
                },
                invoice: {
                  select: {
                    invoiceNumber: true,
                    title: true,
                    billingYear: true,
                    billingMonth: true,
                  },
                },
              },
            },
          },
        }),
      ]);

      return {
        schoolProfile,
        receipts: receipts.map((r) => ({
          id: r.id,
          receiptNumber: r.receiptNumber,
          issuedAt: r.issuedAt,
          amount: Number(r.payment.amount),
          paymentMethod: r.payment.paymentMethod,
          referenceNote: r.payment.referenceNote,
          studentCode: r.payment.student.studentCode,
          studentName: r.payment.student.fullName,
          invoiceNumber: r.payment.invoice.invoiceNumber,
          invoiceTitle: r.payment.invoice.title,
          billingYear: r.payment.invoice.billingYear,
          billingMonth: r.payment.invoice.billingMonth,
          snapshot: r.snapshotJson as unknown as ReceiptSnapshotData,
        })),
      };
    },
  );
}

export async function getExpensesOverview() {
  return cachedQuery("finance:expenses-overview", ["finance"], async () => {
    await ensureDefaultFinanceSetup();

    const [categories, expenses] = await Promise.all([
      prisma.expenseCategory.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
      prisma.expense.findMany({
        orderBy: [{ expenseDate: "desc" }, { createdAt: "desc" }],
        include: {
          category: { select: { id: true, name: true } },
        },
      }),
    ]);

    return {
      categories,
      expenses: expenses.map((e) => ({
        id: e.id,
        title: e.title,
        categoryId: e.categoryId,
        categoryName: e.category.name,
        amount: Number(e.amount),
        expenseDate: e.expenseDate,
        paymentMethod: e.paymentMethod,
        description: e.description,
      })),
    };
  });
}

export async function getGuardianFeeHistory(params: {
  userId: string;
  userEmail: string;
}) {
  return cachedQuery(
    `guardian:fees:${params.userId}`,
    ["students", "finance"],
    async () => {
      await ensureDefaultFinanceSetup();

      const normalizedEmail = params.userEmail.trim().toLowerCase();
      await prisma.guardian.updateMany({
        where: {
          userId: null,
          email: { equals: normalizedEmail, mode: "insensitive" },
        },
        data: { userId: params.userId },
      });

      const links = await prisma.guardianStudent.findMany({
        where: { guardian: { userId: params.userId } },
        select: { studentId: true },
      });

      const studentIds = links.map((l) => l.studentId);
      if (studentIds.length === 0) {
        return {
          schoolProfile: await getSchoolProfileInfo(),
          invoices: [],
          receipts: [],
        };
      }

      const [schoolProfile, invoices, receipts] = await Promise.all([
        getSchoolProfileInfo(),
        prisma.feeInvoice.findMany({
          where: { studentId: { in: studentIds } },
          orderBy: [
            { billingYear: "desc" },
            { billingMonth: "desc" },
            { createdAt: "desc" },
          ],
          include: {
            student: { select: { studentCode: true, fullName: true } },
            enrollment: {
              select: { class: { select: { name: true } }, rollNumber: true },
            },
          },
        }),
        prisma.receipt.findMany({
          where: { payment: { studentId: { in: studentIds }, isVoided: false } },
          orderBy: { issuedAt: "desc" },
          include: {
            payment: {
              include: {
                student: { select: { studentCode: true, fullName: true } },
                invoice: {
                  select: { title: true, billingYear: true, billingMonth: true },
                },
              },
            },
          },
        }),
      ]);

      return {
        schoolProfile,
        invoices: invoices.map((inv) => ({
          id: inv.id,
          invoiceNumber: inv.invoiceNumber,
          title: inv.title,
          billingYear: inv.billingYear,
          billingMonth: inv.billingMonth,
          totalAmount: Number(inv.totalAmount),
          paidAmount: Number(inv.paidAmount),
          dueAmount: Number(inv.dueAmount),
          status: inv.status,
          studentCode: inv.student.studentCode,
          studentName: inv.student.fullName,
          className: inv.enrollment.class.name,
        })),
        receipts: receipts.map((r) => ({
          id: r.id,
          receiptNumber: r.receiptNumber,
          issuedAt: r.issuedAt,
          amount: Number(r.payment.amount),
          paymentMethod: r.payment.paymentMethod,
          studentCode: r.payment.student.studentCode,
          studentName: r.payment.student.fullName,
          invoiceTitle: r.payment.invoice.title,
          snapshot: r.snapshotJson as unknown as ReceiptSnapshotData,
        })),
      };
    },
  );
}
