-- CreateEnum
CREATE TYPE "MeetingProvider" AS ENUM ('GOOGLE_MEET');

-- CreateEnum
CREATE TYPE "MeetingSource" AS ENUM ('MANUAL');

-- CreateTable
CREATE TABLE "LessonMeeting" (
    "id" TEXT NOT NULL,
    "lessonId" TEXT NOT NULL,
    "provider" "MeetingProvider" NOT NULL DEFAULT 'GOOGLE_MEET',
    "source" "MeetingSource" NOT NULL DEFAULT 'MANUAL',
    "meetingUrl" TEXT NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LessonMeeting_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LessonMeeting_lessonId_key" ON "LessonMeeting"("lessonId");

-- AddForeignKey
ALTER TABLE "LessonMeeting" ADD CONSTRAINT "LessonMeeting_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lesson"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
