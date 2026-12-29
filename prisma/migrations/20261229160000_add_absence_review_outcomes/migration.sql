-- CreateEnum
CREATE TYPE "LessonClassAccountingStatus" AS ENUM ('NOT_DECIDED', 'USED', 'NOT_USED');

-- AlterEnum
ALTER TYPE "LessonAttendanceStatus" ADD VALUE 'EXCUSED_ABSENCE';

-- AlterTable
ALTER TABLE "LessonBooking" ADD COLUMN     "absenceReviewVersion" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "classAccountingStatus" "LessonClassAccountingStatus" NOT NULL DEFAULT 'NOT_DECIDED';

-- CreateTable
CREATE TABLE "LessonAbsenceReview" (
    "id" TEXT NOT NULL,
    "lessonBookingId" TEXT NOT NULL,
    "revision" INTEGER NOT NULL,
    "reviewedById" TEXT NOT NULL,
    "reviewedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "attendanceStatus" "LessonAttendanceStatus" NOT NULL,
    "classAccountingStatus" "LessonClassAccountingStatus" NOT NULL,
    "studentMessage" VARCHAR(1000),

    CONSTRAINT "LessonAbsenceReview_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LessonAbsenceReview_reviewedById_reviewedAt_idx" ON "LessonAbsenceReview"("reviewedById", "reviewedAt");

-- CreateIndex
CREATE UNIQUE INDEX "LessonAbsenceReview_lessonBookingId_revision_key" ON "LessonAbsenceReview"("lessonBookingId", "revision");

-- AddForeignKey
ALTER TABLE "LessonAbsenceReview" ADD CONSTRAINT "LessonAbsenceReview_lessonBookingId_fkey" FOREIGN KEY ("lessonBookingId") REFERENCES "LessonBooking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LessonAbsenceReview" ADD CONSTRAINT "LessonAbsenceReview_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Review snapshots must contain two explicit decisions; an undecided class is not a completed review.
-- Compare attendance as text so PostgreSQL can check the enum's new label in the same migration.
ALTER TABLE "LessonAbsenceReview"
ADD CONSTRAINT "LessonAbsenceReview_revision_check" CHECK ("revision" > 0),
ADD CONSTRAINT "LessonAbsenceReview_attendance_check" CHECK ("attendanceStatus"::text IN ('MISSED', 'EXCUSED_ABSENCE')),
ADD CONSTRAINT "LessonAbsenceReview_accounting_check" CHECK ("classAccountingStatus" IN ('USED', 'NOT_USED'));

ALTER TABLE "LessonBooking"
ADD CONSTRAINT "LessonBooking_absenceReviewVersion_check" CHECK ("absenceReviewVersion" >= 0);
