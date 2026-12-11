import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "../../../prisma/generated/client/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  pgPool: Pool | undefined;
};

function createPrismaClient(): PrismaClient {
  const pool =
    globalForPrisma.pgPool ??
    new Pool({
      connectionString: process.env.DATABASE_URL,
    });

  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.pgPool = pool;
  }

  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

function isStaleClient(client: PrismaClient | undefined): boolean {
  if (!client) return true;
  if (!(client instanceof PrismaClient)) return true;

  // Guard against stale HMR-cached clients after `prisma generate` adds new models.
  const record = client as unknown as Record<string, unknown>;
  return (
    typeof record.schoolClass === "undefined" ||
    typeof record.academicYear === "undefined" ||
    typeof record.student === "undefined" ||
    typeof record.studentEnrollment === "undefined" ||
    typeof record.admissionApplication === "undefined" ||
    typeof record.feeCategory === "undefined" ||
    typeof record.feeInvoice === "undefined" ||
    typeof record.payment === "undefined" ||
    typeof record.receipt === "undefined" ||
    typeof record.expense === "undefined" ||
    typeof record.examination === "undefined" ||
    typeof record.examMark === "undefined" ||
    typeof record.schoolMessage === "undefined" ||
    typeof record.schoolMessageRecipient === "undefined"
  );
}

function getPrismaClient(): PrismaClient {
  if (isStaleClient(globalForPrisma.prisma)) {
    if (globalForPrisma.prisma) {
      void globalForPrisma.prisma.$disconnect().catch(() => {});
    }
    const fresh = createPrismaClient();
    if (process.env.NODE_ENV !== "production") {
      globalForPrisma.prisma = fresh;
    }
    return fresh;
  }

  return globalForPrisma.prisma as PrismaClient;
}

export const prisma = getPrismaClient();
