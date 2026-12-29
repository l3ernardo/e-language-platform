-- Add teacher-configured individual lesson duration.
ALTER TABLE "TeacherSchedulingPreferences"
ADD COLUMN "individualLessonDurationMinutes" INTEGER;

ALTER TABLE "TeacherSchedulingPreferences"
ADD CONSTRAINT "TeacherSchedulingPreferences_individualLessonDurationMinutes_check"
CHECK ("individualLessonDurationMinutes" IS NULL OR "individualLessonDurationMinutes" IN (30, 45, 60));

-- Attendance belongs to each student booking so the model remains group-ready.
CREATE TYPE "LessonAttendanceStatus" AS ENUM ('NOT_RECORDED', 'ATTENDED', 'MISSED');

ALTER TABLE "LessonBooking"
ADD COLUMN "attendanceStatus" "LessonAttendanceStatus" NOT NULL DEFAULT 'NOT_RECORDED';

-- Distinguish student-requested slots so a declined or cancelled request releases its reservation.
ALTER TABLE "Lesson"
ADD COLUMN "createdFromStudentBooking" BOOLEAN NOT NULL DEFAULT false;
