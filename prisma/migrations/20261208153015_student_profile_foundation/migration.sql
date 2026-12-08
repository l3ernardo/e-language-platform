-- CreateEnum
CREATE TYPE "StudentStatusReason" AS ENUM ('REGISTRATION_INCOMPLETE', 'PAYMENT_AWAITING_CONFIRMATION', 'OVERDUE_PAYMENT', 'HOLIDAYS', 'SICK_LEAVE', 'TEMPORARY_PAUSE', 'COURSE_COMPLETED', 'WITHDRAWN', 'OTHER', 'REGISTRATION_COMPLETED', 'PAYMENT_CONFIRMED', 'REACTIVATED');

-- AlterTable
ALTER TABLE "Student" ADD COLUMN     "dateOfBirth" DATE,
ADD COLUMN     "expectedReturnDate" DATE,
ADD COLUMN     "guardianEmail" TEXT,
ADD COLUMN     "guardianName" TEXT,
ADD COLUMN     "guardianPhone" TEXT,
ADD COLUMN     "learningGoals" VARCHAR(5000),
ADD COLUMN     "learningLanguage" TEXT,
ADD COLUMN     "preferredName" TEXT,
ADD COLUMN     "proficiencyLevel" TEXT,
ADD COLUMN     "statusChangedAt" TIMESTAMPTZ(3),
ADD COLUMN     "statusReason" "StudentStatusReason",
ADD COLUMN     "timeZone" TEXT;

-- CreateTable
CREATE TABLE "StudentStatusHistory" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "changedById" TEXT NOT NULL,
    "previousStatus" "StudentStatus",
    "newStatus" "StudentStatus" NOT NULL,
    "reason" "StudentStatusReason",
    "observation" VARCHAR(2000),
    "expectedReturnDate" DATE,
    "changedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudentStatusHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentTeacherNote" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "content" VARCHAR(5000) NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudentTeacherNote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StudentStatusHistory_studentId_changedAt_idx" ON "StudentStatusHistory"("studentId", "changedAt");

-- CreateIndex
CREATE INDEX "StudentStatusHistory_changedById_idx" ON "StudentStatusHistory"("changedById");

-- CreateIndex
CREATE INDEX "StudentTeacherNote_studentId_createdAt_idx" ON "StudentTeacherNote"("studentId", "createdAt");

-- CreateIndex
CREATE INDEX "StudentTeacherNote_authorId_idx" ON "StudentTeacherNote"("authorId");

-- AddForeignKey
ALTER TABLE "StudentStatusHistory" ADD CONSTRAINT "StudentStatusHistory_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentStatusHistory" ADD CONSTRAINT "StudentStatusHistory_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentTeacherNote" ADD CONSTRAINT "StudentTeacherNote_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentTeacherNote" ADD CONSTRAINT "StudentTeacherNote_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
