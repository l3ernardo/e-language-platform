-- Add explicit student-facing publication state to teacher class feedback.
ALTER TABLE "TeacherClassAssessment"
ADD COLUMN "publishedAt" TIMESTAMPTZ(3);
