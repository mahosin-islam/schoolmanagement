-- CreateEnum
CREATE TYPE "MessageDirection" AS ENUM ('STAFF_TO_GUARDIAN', 'GUARDIAN_TO_STAFF');

-- CreateEnum
CREATE TYPE "MessageTargetScope" AS ENUM ('ALL_SCHOOL', 'CLASS', 'INDIVIDUAL', 'SCHOOL_OFFICE');

-- CreateTable
CREATE TABLE "school_message" (
    "id" TEXT NOT NULL,
    "direction" "MessageDirection" NOT NULL,
    "targetScope" "MessageTargetScope" NOT NULL,
    "targetLabel" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "isUrgent" BOOLEAN NOT NULL DEFAULT false,
    "sendEmailAlert" BOOLEAN NOT NULL DEFAULT true,
    "senderId" TEXT NOT NULL,
    "studentId" TEXT,
    "replyToId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "school_message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "school_message_recipient" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "recipientUserId" TEXT,
    "recipientEmail" TEXT NOT NULL,
    "recipientName" TEXT NOT NULL,
    "matchedStudentsNote" TEXT,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "readAt" TIMESTAMP(3),
    "emailSent" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "school_message_recipient_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "school_message_direction_createdAt_idx" ON "school_message"("direction", "createdAt");

-- CreateIndex
CREATE INDEX "school_message_senderId_createdAt_idx" ON "school_message"("senderId", "createdAt");

-- CreateIndex
CREATE INDEX "school_message_recipient_recipientUserId_isRead_idx" ON "school_message_recipient"("recipientUserId", "isRead");

-- CreateIndex
CREATE INDEX "school_message_recipient_recipientEmail_isRead_idx" ON "school_message_recipient"("recipientEmail", "isRead");

-- CreateIndex
CREATE UNIQUE INDEX "school_message_recipient_messageId_recipientEmail_key" ON "school_message_recipient"("messageId", "recipientEmail");

-- AddForeignKey
ALTER TABLE "school_message" ADD CONSTRAINT "school_message_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_message" ADD CONSTRAINT "school_message_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "student"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_message" ADD CONSTRAINT "school_message_replyToId_fkey" FOREIGN KEY ("replyToId") REFERENCES "school_message"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_message_recipient" ADD CONSTRAINT "school_message_recipient_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "school_message"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_message_recipient" ADD CONSTRAINT "school_message_recipient_recipientUserId_fkey" FOREIGN KEY ("recipientUserId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
