ALTER TABLE "TeacherSchedulingPreferences"
DROP CONSTRAINT "TeacherSchedulingPreferences_teacherId_fkey",
ADD CONSTRAINT "TeacherSchedulingPreferences_teacherId_fkey"
FOREIGN KEY ("teacherId")
REFERENCES "user"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;

ALTER TABLE "Lesson"
ADD CONSTRAINT "Lesson_duration_check"
CHECK ("endsAt" > "startsAt");

ALTER TABLE "Lesson"
ADD CONSTRAINT "Lesson_capacity_check"
CHECK ("capacity" >= 1);

ALTER TABLE "Lesson"
ADD CONSTRAINT "Lesson_individual_capacity_check"
CHECK ("kind" <> 'INDIVIDUAL' OR "capacity" = 1);

ALTER TABLE "Lesson"
ADD CONSTRAINT "Lesson_revision_check"
CHECK ("revision" >= 0);
