"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { AuthError, requireAdmin, requireStaffOrAdmin } from "@/lib/auth/guards";
import { invalidateQueryCache } from "@/lib/cache/query-cache";
import { prisma } from "@/lib/db/prisma";
import type { ActionResult } from "@/types/action";
import type {
  FeeFrequency,
  PaymentMethod,
} from "../../../prisma/generated/client/client";
import { getMonthLabel, type ReceiptSnapshotData } from "./constants";

function formatInvoiceNumber(year: number, serial: number): string {
  return `INV-${year}-${String(serial).padStart(4, "0")}`;
}

function formatReceiptNumber(year: number, serial: number): string {
  return `RCP-${year}-${String(serial).padStart(4, "0")}`;
}

function revalidateFinancePaths() {
  invalidateQueryCache("finance");
  revalidatePath("/staff");
  revalidatePath("/staff/collect");
  revalidatePath("/staff/invoices");
  revalidatePath("/staff/receipts");
  revalidatePath("/staff/expenses");
  revalidatePath("/admin");
  revalidatePath("/admin/finance");
  revalidatePath("/guardian");
  revalidatePath("/guardian/fees");
}

export async function upsertFeeStructureAction(input: {
  academicYearId: string;
  classId: string;
  feeCategoryId: string;
  amount: number;
}): Promise<ActionResult> {
  try {
    await requireAdmin();

    if (!input.academicYearId || !input.classId || !input.feeCategoryId) {
      return {
        success: false,
        error: "Academic year, class, and fee category are required.",
        code: "VALIDATION_ERROR",
      };
    }

    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      return {
        success: false,
        error: "Fee amount must be greater than 0.",
        code: "VALIDATION_ERROR",
      };
    }

    await prisma.feeStructure.upsert({
      where: {
        academicYearId_classId_feeCategoryId: {
          academicYearId: input.academicYearId,
          classId: input.classId,
          feeCategoryId: input.feeCategoryId,
        },
      },
      update: {
        amount: input.amount,
        isActive: true,
      },
      create: {
        academicYearId: input.academicYearId,
        classId: input.classId,
        feeCategoryId: input.feeCategoryId,
        amount: input.amount,
        isMandatory: true,
        isActive: true,
      },
    });

    revalidateFinancePaths();

    return {
      success: true,
      data: undefined,
      message: "Fee structure saved successfully.",
    };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, error: error.message, code: "FORBIDDEN" };
    }
    return {
      success: false,
      error: "Could not save fee structure.",
      code: "INTERNAL_ERROR",
    };
  }
}

export async function createFeeCategoryAction(input: {
  name: string;
  code: string;
  frequency: FeeFrequency;
}): Promise<ActionResult> {
  try {
    await requireAdmin();

    const name = input.name.trim();
    const code = input.code.trim().toUpperCase().replace(/[^A-Z0-9_]/g, "");

    if (name.length < 2 || code.length < 2) {
      return {
        success: false,
        error: "Category name and code are required.",
        code: "VALIDATION_ERROR",
      };
    }

    await prisma.feeCategory.create({
      data: {
        name,
        code,
        frequency: input.frequency,
      },
    });

    revalidateFinancePaths();

    return {
      success: true,
      data: undefined,
      message: `Fee category "${name}" added.`,
    };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, error: error.message, code: "FORBIDDEN" };
    }
    return {
      success: false,
      error: "Category name or code already exists.",
      code: "CONFLICT",
    };
  }
}

export async function generateMonthlyInvoicesAction(input: {
  academicYearId: string;
  billingYear: number;
  billingMonth: number;
  classId?: string;
}): Promise<ActionResult<{ createdCount: number; skippedCount: number }>> {
  try {
    const ctx = await requireStaffOrAdmin();

    if (
      !input.academicYearId ||
      !Number.isInteger(input.billingMonth) ||
      input.billingMonth < 1 ||
      input.billingMonth > 12
    ) {
      return {
        success: false,
        error: "Valid academic year and billing month (1–12) are required.",
        code: "VALIDATION_ERROR",
      };
    }

    const enrollments = await prisma.studentEnrollment.findMany({
      where: {
        academicYearId: input.academicYearId,
        status: "ACTIVE",
        student: { status: "ACTIVE" },
        ...(input.classId && input.classId !== "ALL"
          ? { classId: input.classId }
          : {}),
      },
      include: {
        class: { select: { id: true, name: true } },
      },
    });

    if (enrollments.length === 0) {
      return {
        success: false,
        error: "No active enrolled students found for the selected filter.",
        code: "NOT_FOUND",
      };
    }

    const monthlyStructures = await prisma.feeStructure.findMany({
      where: {
        academicYearId: input.academicYearId,
        isActive: true,
        isMandatory: true,
        feeCategory: { frequency: "MONTHLY", isActive: true },
      },
      include: {
        feeCategory: { select: { id: true, name: true } },
      },
    });

    const structuresByClass = new Map<
      string,
      { feeCategoryId: string; title: string; amount: number }[]
    >();
    for (const s of monthlyStructures) {
      const list = structuresByClass.get(s.classId) ?? [];
      list.push({
        feeCategoryId: s.feeCategory.id,
        title: s.feeCategory.name,
        amount: Number(s.amount),
      });
      structuresByClass.set(s.classId, list);
    }

    const monthName = getMonthLabel(input.billingMonth, "en");
    const title = `${monthName} ${input.billingYear} Monthly Fee`;

    let createdCount = 0;
    let skippedCount = 0;

    for (const enrollment of enrollments) {
      const classItems = structuresByClass.get(enrollment.classId);
      if (!classItems || classItems.length === 0) {
        skippedCount++;
        continue;
      }

      const existing = await prisma.feeInvoice.findUnique({
        where: {
          studentId_academicYearId_billingYear_billingMonth: {
            studentId: enrollment.studentId,
            academicYearId: input.academicYearId,
            billingYear: input.billingYear,
            billingMonth: input.billingMonth,
          },
        },
        select: { id: true },
      });

      if (existing) {
        skippedCount++;
        continue;
      }

      const totalAmount = classItems.reduce((sum, item) => sum + item.amount, 0);

      await prisma.$transaction(async (tx) => {
        const tempNo = `TEMP-${crypto.randomUUID()}`;
        const created = await tx.feeInvoice.create({
          data: {
            invoiceNumber: tempNo,
            studentId: enrollment.studentId,
            enrollmentId: enrollment.id,
            academicYearId: input.academicYearId,
            billingYear: input.billingYear,
            billingMonth: input.billingMonth,
            title,
            totalAmount,
            paidAmount: 0,
            dueAmount: totalAmount,
            status: "UNPAID",
            createdById: ctx.user.id,
            items: {
              create: classItems.map((item) => ({
                feeCategoryId: item.feeCategoryId,
                title: item.title,
                amount: item.amount,
              })),
            },
          },
          select: { id: true, invoiceSerial: true },
        });

        await tx.feeInvoice.update({
          where: { id: created.id },
          data: {
            invoiceNumber: formatInvoiceNumber(
              input.billingYear,
              created.invoiceSerial,
            ),
          },
        });
      });

      createdCount++;
    }

    revalidateFinancePaths();

    return {
      success: true,
      data: { createdCount, skippedCount },
      message: `Generated ${createdCount} invoice(s) for ${monthName} ${input.billingYear} (${skippedCount} skipped/already billed).`,
    };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, error: error.message, code: "FORBIDDEN" };
    }
    return {
      success: false,
      error: "Could not generate monthly invoices.",
      code: "INTERNAL_ERROR",
    };
  }
}

export async function createSingleInvoiceAction(input: {
  studentId: string;
  enrollmentId: string;
  academicYearId: string;
  billingYear: number;
  billingMonth: number | null;
  title: string;
  amount: number;
  notes?: string;
}): Promise<ActionResult<{ invoiceId: string; invoiceNumber: string }>> {
  try {
    const ctx = await requireStaffOrAdmin();

    const title = input.title.trim();
    if (title.length < 2 || !Number.isFinite(input.amount) || input.amount <= 0) {
      return {
        success: false,
        error: "Valid invoice title and amount greater than 0 are required.",
        code: "VALIDATION_ERROR",
      };
    }

    if (input.billingMonth !== null) {
      const existing = await prisma.feeInvoice.findUnique({
        where: {
          studentId_academicYearId_billingYear_billingMonth: {
            studentId: input.studentId,
            academicYearId: input.academicYearId,
            billingYear: input.billingYear,
            billingMonth: input.billingMonth,
          },
        },
        select: { id: true, invoiceNumber: true },
      });
      if (existing) {
        return {
          success: false,
          error: `An invoice (${existing.invoiceNumber}) already exists for this student for that month.`,
          code: "CONFLICT",
        };
      }
    }

    const created = await prisma.$transaction(async (tx) => {
      const tempNo = `TEMP-${crypto.randomUUID()}`;
      const inv = await tx.feeInvoice.create({
        data: {
          invoiceNumber: tempNo,
          studentId: input.studentId,
          enrollmentId: input.enrollmentId,
          academicYearId: input.academicYearId,
          billingYear: input.billingYear,
          billingMonth: input.billingMonth,
          title,
          totalAmount: input.amount,
          paidAmount: 0,
          dueAmount: input.amount,
          status: "UNPAID",
          notes: input.notes?.trim() || null,
          createdById: ctx.user.id,
          items: {
            create: [{ title, amount: input.amount }],
          },
        },
        select: { id: true, invoiceSerial: true },
      });

      const finalNo = formatInvoiceNumber(input.billingYear, inv.invoiceSerial);
      await tx.feeInvoice.update({
        where: { id: inv.id },
        data: { invoiceNumber: finalNo },
      });

      return { invoiceId: inv.id, invoiceNumber: finalNo };
    });

    revalidateFinancePaths();

    return {
      success: true,
      data: created,
      message: `Invoice ${created.invoiceNumber} created.`,
    };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, error: error.message, code: "FORBIDDEN" };
    }
    return {
      success: false,
      error: "Could not create invoice.",
      code: "INTERNAL_ERROR",
    };
  }
}

export async function collectFeePaymentAction(input: {
  invoiceId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  referenceNote?: string;
}): Promise<ActionResult<{ receipt: ReceiptSnapshotData }>> {
  try {
    const ctx = await requireStaffOrAdmin();

    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      return {
        success: false,
        error: "Payment amount must be greater than 0.",
        code: "VALIDATION_ERROR",
      };
    }

    const receiptSnapshot = await prisma.$transaction(async (tx) => {
      const invoice = await tx.feeInvoice.findUnique({
        where: { id: input.invoiceId },
        include: {
          student: { select: { id: true, studentCode: true, fullName: true } },
          enrollment: {
            select: {
              rollNumber: true,
              class: { select: { name: true } },
            },
          },
          academicYear: { select: { name: true } },
          items: { select: { title: true, amount: true } },
        },
      });

      if (!invoice) {
        throw new Error("INVOICE_NOT_FOUND");
      }

      if (invoice.status === "PAID" || invoice.status === "VOID") {
        throw new Error("INVOICE_CLOSED");
      }

      const currentDue = Number(invoice.dueAmount);
      if (input.amount > currentDue + 0.001) {
        throw new Error("EXCEEDS_DUE");
      }

      const newPaid = Number((Number(invoice.paidAmount) + input.amount).toFixed(2));
      const newDue = Math.max(0, Number((Number(invoice.totalAmount) - newPaid).toFixed(2)));
      const nextStatus = newDue <= 0 ? "PAID" : "PARTIAL";

      const payment = await tx.payment.create({
        data: {
          invoiceId: invoice.id,
          studentId: invoice.studentId,
          amount: input.amount,
          paymentMethod: input.paymentMethod,
          referenceNote: input.referenceNote?.trim() || null,
          collectedById: ctx.user.id,
        },
        select: { id: true, paymentDate: true },
      });

      await tx.feeInvoice.update({
        where: { id: invoice.id },
        data: {
          paidAmount: newPaid,
          dueAmount: newDue,
          status: nextStatus,
        },
      });

      const tempReceiptNo = `TEMP-${crypto.randomUUID()}`;
      const issuedAt = payment.paymentDate;
      const year = issuedAt.getFullYear();

      const snapshotPlaceholder: ReceiptSnapshotData = {
        receiptNumber: tempReceiptNo,
        issuedAt: issuedAt.toISOString(),
        invoiceNumber: invoice.invoiceNumber,
        invoiceTitle: invoice.title,
        billingYear: invoice.billingYear,
        billingMonth: invoice.billingMonth,
        studentCode: invoice.student.studentCode,
        studentName: invoice.student.fullName,
        className: invoice.enrollment.class.name,
        rollNumber: invoice.enrollment.rollNumber,
        academicYearName: invoice.academicYear.name,
        paymentMethod: input.paymentMethod,
        referenceNote: input.referenceNote?.trim() || null,
        paidAmountNow: input.amount,
        invoiceTotal: Number(invoice.totalAmount),
        invoicePaidTotal: newPaid,
        invoiceDueAfter: newDue,
        collectedByName: ctx.user.name || ctx.user.email,
        items: invoice.items.map((item) => ({
          title: item.title,
          amount: Number(item.amount),
        })),
      };

      const createdReceipt = await tx.receipt.create({
        data: {
          receiptNumber: tempReceiptNo,
          paymentId: payment.id,
          issuedAt,
          issuedById: ctx.user.id,
          snapshotJson: snapshotPlaceholder as unknown as object,
        },
        select: { id: true, receiptSerial: true },
      });

      const finalReceiptNo = formatReceiptNumber(year, createdReceipt.receiptSerial);
      const finalSnapshot: ReceiptSnapshotData = {
        ...snapshotPlaceholder,
        receiptNumber: finalReceiptNo,
      };

      await tx.receipt.update({
        where: { id: createdReceipt.id },
        data: {
          receiptNumber: finalReceiptNo,
          snapshotJson: finalSnapshot as unknown as object,
        },
      });

      return finalSnapshot;
    });

    revalidateFinancePaths();

    return {
      success: true,
      data: { receipt: receiptSnapshot },
      message: `Payment collected! Official Receipt ${receiptSnapshot.receiptNumber} issued.`,
    };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, error: error.message, code: "FORBIDDEN" };
    }
    if (error instanceof Error) {
      if (error.message === "INVOICE_NOT_FOUND") {
        return { success: false, error: "Invoice not found.", code: "NOT_FOUND" };
      }
      if (error.message === "INVOICE_CLOSED") {
        return {
          success: false,
          error: "This invoice is already fully paid or voided.",
          code: "CONFLICT",
        };
      }
      if (error.message === "EXCEEDS_DUE") {
        return {
          success: false,
          error: "Payment amount cannot exceed the remaining due amount.",
          code: "VALIDATION_ERROR",
        };
      }
    }
    return {
      success: false,
      error: "Could not record fee payment.",
      code: "INTERNAL_ERROR",
    };
  }
}

export async function collectDirectMonthFeeAction(input: {
  studentId: string;
  enrollmentId: string;
  academicYearId: string;
  billingYear: number;
  billingMonth: number | null;
  title?: string;
  items: { feeCategoryId?: string | null; title: string; amount: number }[];
  payAmount: number;
  paymentMethod: PaymentMethod;
  referenceNote?: string;
  saveAsUnpaidOnly?: boolean;
}): Promise<
  ActionResult<{
    invoiceNumber: string;
    receipt: ReceiptSnapshotData | null;
  }>
> {
  try {
    const ctx = await requireStaffOrAdmin();

    const validItems = input.items
      .map((item) => ({
        feeCategoryId: item.feeCategoryId || null,
        title: item.title.trim(),
        amount: Number(item.amount),
      }))
      .filter((item) => item.title.length > 0 && Number.isFinite(item.amount) && item.amount > 0);

    if (validItems.length === 0) {
      return {
        success: false,
        error: "Please select at least one fee item with an amount greater than 0.",
        code: "VALIDATION_ERROR",
      };
    }

    const totalAmount = Number(
      validItems.reduce((sum, item) => sum + item.amount, 0).toFixed(2),
    );

    const saveAsUnpaidOnly = Boolean(input.saveAsUnpaidOnly);
    const payAmount = saveAsUnpaidOnly ? 0 : Number(input.payAmount);

    if (!saveAsUnpaidOnly && (!Number.isFinite(payAmount) || payAmount <= 0)) {
      return {
        success: false,
        error: "Payment amount must be greater than 0.",
        code: "VALIDATION_ERROR",
      };
    }

    if (!saveAsUnpaidOnly && payAmount > totalAmount + 0.001) {
      return {
        success: false,
        error: "Payment amount cannot exceed the total fee amount.",
        code: "VALIDATION_ERROR",
      };
    }

    if (input.billingMonth !== null) {
      const existing = await prisma.feeInvoice.findUnique({
        where: {
          studentId_academicYearId_billingYear_billingMonth: {
            studentId: input.studentId,
            academicYearId: input.academicYearId,
            billingYear: input.billingYear,
            billingMonth: input.billingMonth,
          },
        },
        select: { id: true, invoiceNumber: true },
      });

      if (existing) {
        return {
          success: false,
          error: `An invoice (${existing.invoiceNumber}) already exists for this month. Select it to collect the remaining due.`,
          code: "CONFLICT",
        };
      }
    }

    const monthName = getMonthLabel(input.billingMonth, "en");
    const invoiceTitle =
      input.title?.trim() ||
      (input.billingMonth
        ? `${monthName} ${input.billingYear} Fee`
        : `${input.billingYear} Additional Fee`);

    const outcome = await prisma.$transaction(async (tx) => {
      const enrollment = await tx.studentEnrollment.findUnique({
        where: { id: input.enrollmentId },
        include: {
          student: { select: { id: true, studentCode: true, fullName: true } },
          class: { select: { name: true } },
          academicYear: { select: { name: true } },
        },
      });

      if (!enrollment) {
        throw new Error("ENROLLMENT_NOT_FOUND");
      }

      const dueAfter = Math.max(0, Number((totalAmount - payAmount).toFixed(2)));
      const nextStatus =
        payAmount <= 0 ? "UNPAID" : dueAfter <= 0 ? "PAID" : "PARTIAL";

      const tempInvNo = `TEMP-${crypto.randomUUID()}`;
      const inv = await tx.feeInvoice.create({
        data: {
          invoiceNumber: tempInvNo,
          studentId: input.studentId,
          enrollmentId: input.enrollmentId,
          academicYearId: input.academicYearId,
          billingYear: input.billingYear,
          billingMonth: input.billingMonth,
          title: invoiceTitle,
          totalAmount,
          paidAmount: payAmount,
          dueAmount: dueAfter,
          status: nextStatus,
          createdById: ctx.user.id,
          items: {
            create: validItems.map((item) => ({
              feeCategoryId: item.feeCategoryId,
              title: item.title,
              amount: item.amount,
            })),
          },
        },
        select: { id: true, invoiceSerial: true },
      });

      const finalInvoiceNo = formatInvoiceNumber(
        input.billingYear,
        inv.invoiceSerial,
      );
      await tx.feeInvoice.update({
        where: { id: inv.id },
        data: { invoiceNumber: finalInvoiceNo },
      });

      if (saveAsUnpaidOnly) {
        return { invoiceNumber: finalInvoiceNo, receipt: null };
      }

      const payment = await tx.payment.create({
        data: {
          invoiceId: inv.id,
          studentId: input.studentId,
          amount: payAmount,
          paymentMethod: input.paymentMethod,
          referenceNote: input.referenceNote?.trim() || null,
          collectedById: ctx.user.id,
        },
        select: { id: true, paymentDate: true },
      });

      const tempReceiptNo = `TEMP-${crypto.randomUUID()}`;
      const issuedAt = payment.paymentDate;
      const receiptYear = issuedAt.getFullYear();

      const snapshotPlaceholder: ReceiptSnapshotData = {
        receiptNumber: tempReceiptNo,
        issuedAt: issuedAt.toISOString(),
        invoiceNumber: finalInvoiceNo,
        invoiceTitle,
        billingYear: input.billingYear,
        billingMonth: input.billingMonth,
        studentCode: enrollment.student.studentCode,
        studentName: enrollment.student.fullName,
        className: enrollment.class.name,
        rollNumber: enrollment.rollNumber,
        academicYearName: enrollment.academicYear.name,
        paymentMethod: input.paymentMethod,
        referenceNote: input.referenceNote?.trim() || null,
        paidAmountNow: payAmount,
        invoiceTotal: totalAmount,
        invoicePaidTotal: payAmount,
        invoiceDueAfter: dueAfter,
        collectedByName: ctx.user.name || ctx.user.email,
        items: validItems.map((item) => ({
          title: item.title,
          amount: item.amount,
        })),
      };

      const createdReceipt = await tx.receipt.create({
        data: {
          receiptNumber: tempReceiptNo,
          paymentId: payment.id,
          issuedAt,
          issuedById: ctx.user.id,
          snapshotJson: snapshotPlaceholder as unknown as object,
        },
        select: { id: true, receiptSerial: true },
      });

      const finalReceiptNo = formatReceiptNumber(
        receiptYear,
        createdReceipt.receiptSerial,
      );
      const finalSnapshot: ReceiptSnapshotData = {
        ...snapshotPlaceholder,
        receiptNumber: finalReceiptNo,
      };

      await tx.receipt.update({
        where: { id: createdReceipt.id },
        data: {
          receiptNumber: finalReceiptNo,
          snapshotJson: finalSnapshot as unknown as object,
        },
      });

      return { invoiceNumber: finalInvoiceNo, receipt: finalSnapshot };
    });

    revalidateFinancePaths();

    return {
      success: true,
      data: outcome,
      message: outcome.receipt
        ? `Fee collected! Official Receipt ${outcome.receipt.receiptNumber} issued.`
        : `Unpaid bill ${outcome.invoiceNumber} saved for this month.`,
    };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, error: error.message, code: "FORBIDDEN" };
    }
    return {
      success: false,
      error: "Could not process fee collection.",
      code: "INTERNAL_ERROR",
    };
  }
}

export async function createExpenseCategoryAction(input: {
  name: string;
}): Promise<ActionResult> {
  try {
    await requireStaffOrAdmin();
    const name = input.name.trim();
    if (name.length < 2) {
      return {
        success: false,
        error: "Category name is required.",
        code: "VALIDATION_ERROR",
      };
    }

    await prisma.expenseCategory.create({ data: { name } });
    revalidateFinancePaths();

    return {
      success: true,
      data: undefined,
      message: `Expense category "${name}" added.`,
    };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, error: error.message, code: "FORBIDDEN" };
    }
    return {
      success: false,
      error: "Expense category already exists.",
      code: "CONFLICT",
    };
  }
}

export async function createExpenseAction(input: {
  title: string;
  categoryId: string;
  amount: number;
  expenseDate?: string;
  paymentMethod: PaymentMethod;
  description?: string;
}): Promise<ActionResult> {
  try {
    const ctx = await requireStaffOrAdmin();

    const title = input.title.trim();
    if (title.length < 2 || !input.categoryId) {
      return {
        success: false,
        error: "Expense title and category are required.",
        code: "VALIDATION_ERROR",
      };
    }

    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      return {
        success: false,
        error: "Expense amount must be greater than 0.",
        code: "VALIDATION_ERROR",
      };
    }

    await prisma.expense.create({
      data: {
        title,
        categoryId: input.categoryId,
        amount: input.amount,
        expenseDate: input.expenseDate ? new Date(input.expenseDate) : new Date(),
        paymentMethod: input.paymentMethod,
        description: input.description?.trim() || null,
        createdById: ctx.user.id,
      },
    });

    revalidateFinancePaths();

    return {
      success: true,
      data: undefined,
      message: "Expense recorded successfully.",
    };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, error: error.message, code: "FORBIDDEN" };
    }
    return {
      success: false,
      error: "Could not record expense.",
      code: "INTERNAL_ERROR",
    };
  }
}

export async function deleteExpenseAction(input: {
  expenseId: string;
}): Promise<ActionResult> {
  try {
    await requireStaffOrAdmin();
    await prisma.expense.delete({ where: { id: input.expenseId } });
    revalidateFinancePaths();
    return {
      success: true,
      data: undefined,
      message: "Expense deleted.",
    };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, error: error.message, code: "FORBIDDEN" };
    }
    return {
      success: false,
      error: "Could not delete expense.",
      code: "INTERNAL_ERROR",
    };
  }
}
