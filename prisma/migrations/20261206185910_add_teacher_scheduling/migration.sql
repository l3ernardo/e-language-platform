-- CreateEnum
CREATE TYPE "AvailabilityWeekday" AS ENUM ('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY');

-- CreateTable
CREATE TABLE "TeacherSchedulingPreferences" (
    "id" TEXT NOT NULL,
    "teacherId" TEXT NOT NULL,
    "timeZone" TEXT,
    "revision" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeacherSchedulingPreferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeeklyAvailabilityInterval" (
    "id" TEXT NOT NULL,
    "preferencesId" TEXT NOT NULL,
    "dayOfWeek" "AvailabilityWeekday" NOT NULL,
    "startMinute" INTEGER NOT NULL,
    "endMinute" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WeeklyAvailabilityInterval_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AvailabilityDateOverride" (
    "id" TEXT NOT NULL,
    "preferencesId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AvailabilityDateOverride_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AvailabilityDateOverrideInterval" (
    "id" TEXT NOT NULL,
    "overrideId" TEXT NOT NULL,
    "startMinute" INTEGER NOT NULL,
    "endMinute" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AvailabilityDateOverrideInterval_pkey" PRIMARY KEY ("id")
);

-- AddCheckConstraint
ALTER TABLE "WeeklyAvailabilityInterval"
ADD CONSTRAINT "WeeklyAvailabilityInterval_minute_bounds_check"
CHECK ("startMinute" >= 0 AND "startMinute" < "endMinute" AND "endMinute" <= 1440);

-- AddCheckConstraint
ALTER TABLE "AvailabilityDateOverrideInterval"
ADD CONSTRAINT "AvailabilityDateOverrideInterval_minute_bounds_check"
CHECK ("startMinute" >= 0 AND "startMinute" < "endMinute" AND "endMinute" <= 1440);

-- CreateIndex
CREATE UNIQUE INDEX "TeacherSchedulingPreferences_teacherId_key" ON "TeacherSchedulingPreferences"("teacherId");

-- CreateIndex
CREATE INDEX "WeeklyAvailabilityInterval_preferencesId_dayOfWeek_startMin_idx" ON "WeeklyAvailabilityInterval"("preferencesId", "dayOfWeek", "startMinute");

-- CreateIndex
CREATE UNIQUE INDEX "AvailabilityDateOverride_preferencesId_date_key" ON "AvailabilityDateOverride"("preferencesId", "date");

-- CreateIndex
CREATE INDEX "AvailabilityDateOverrideInterval_overrideId_startMinute_idx" ON "AvailabilityDateOverrideInterval"("overrideId", "startMinute");

-- AddForeignKey
ALTER TABLE "TeacherSchedulingPreferences"
ADD CONSTRAINT "TeacherSchedulingPreferences_teacherId_fkey"
FOREIGN KEY ("teacherId")
REFERENCES "user"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyAvailabilityInterval" ADD CONSTRAINT "WeeklyAvailabilityInterval_preferencesId_fkey" FOREIGN KEY ("preferencesId") REFERENCES "TeacherSchedulingPreferences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AvailabilityDateOverride" ADD CONSTRAINT "AvailabilityDateOverride_preferencesId_fkey" FOREIGN KEY ("preferencesId") REFERENCES "TeacherSchedulingPreferences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AvailabilityDateOverrideInterval" ADD CONSTRAINT "AvailabilityDateOverrideInterval_overrideId_fkey" FOREIGN KEY ("overrideId") REFERENCES "AvailabilityDateOverride"("id") ON DELETE CASCADE ON UPDATE CASCADE;
