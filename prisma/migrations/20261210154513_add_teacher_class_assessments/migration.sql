-- CreateTable
CREATE TABLE "TeacherClassAssessment" (
    "id" TEXT NOT NULL,
    "lessonBookingId" TEXT NOT NULL,
    "sourceTranscriptId" TEXT,
    "teacherId" TEXT NOT NULL,
    "observations" TEXT,
    "strengths" TEXT,
    "areasForImprovement" TEXT,
    "pronunciationNotes" TEXT,
    "nextSteps" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeacherClassAssessment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TeacherClassAssessment_lessonBookingId_key" ON "TeacherClassAssessment"("lessonBookingId");

-- CreateIndex
CREATE UNIQUE INDEX "TeacherClassAssessment_sourceTranscriptId_key" ON "TeacherClassAssessment"("sourceTranscriptId");

-- CreateIndex
CREATE INDEX "TeacherClassAssessment_teacherId_updatedAt_idx" ON "TeacherClassAssessment"("teacherId", "updatedAt");

-- AddForeignKey
ALTER TABLE "TeacherClassAssessment" ADD CONSTRAINT "TeacherClassAssessment_lessonBookingId_fkey" FOREIGN KEY ("lessonBookingId") REFERENCES "LessonBooking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherClassAssessment" ADD CONSTRAINT "TeacherClassAssessment_sourceTranscriptId_fkey" FOREIGN KEY ("sourceTranscriptId") REFERENCES "LessonTranscript"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherClassAssessment" ADD CONSTRAINT "TeacherClassAssessment_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
