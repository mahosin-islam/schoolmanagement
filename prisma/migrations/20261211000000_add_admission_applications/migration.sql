-- CreateEnum
CREATE TYPE "ApplicationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "admission_application" (
    "id" TEXT NOT NULL,
    "applicationSerial" SERIAL NOT NULL,
    "applicationNo" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "photoUrl" TEXT,
    "dateOfBirth" TIMESTAMP(3),
    "gender" "Gender",
    "bloodGroup" TEXT,
    "presentAddress" TEXT,
    "fatherName" TEXT,
    "fatherPhone" TEXT,
    "motherName" TEXT,
    "guardianName" TEXT NOT NULL,
    "guardianPhone" TEXT NOT NULL,
    "guardianEmail" TEXT,
    "guardianRelation" TEXT NOT NULL DEFAULT 'Guardian',
    "academicYearId" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "status" "ApplicationStatus" NOT NULL DEFAULT 'PENDING',
    "reviewNote" TEXT,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "approvedStudentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admission_application_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "admission_application_applicationSerial_key" ON "admission_application"("applicationSerial");

-- CreateIndex
CREATE UNIQUE INDEX "admission_application_applicationNo_key" ON "admission_application"("applicationNo");

-- CreateIndex
CREATE INDEX "admission_application_status_idx" ON "admission_application"("status");

-- CreateIndex
CREATE INDEX "admission_application_academicYearId_classId_idx" ON "admission_application"("academicYearId", "classId");

-- AddForeignKey
ALTER TABLE "admission_application" ADD CONSTRAINT "admission_application_academicYearId_fkey" FOREIGN KEY ("academicYearId") REFERENCES "academic_year"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admission_application" ADD CONSTRAINT "admission_application_classId_fkey" FOREIGN KEY ("classId") REFERENCES "school_class"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
