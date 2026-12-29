ALTER TABLE "LessonBooking"
ADD COLUMN "absenceReason" VARCHAR(50),
ADD COLUMN "absenceDetails" VARCHAR(1000),
ADD COLUMN "cancelledByStudent" BOOLEAN NOT NULL DEFAULT false;
