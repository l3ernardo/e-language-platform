-- CreateTable
CREATE TABLE "LessonTranscript" (
    "id" TEXT NOT NULL,
    "lessonBookingId" TEXT NOT NULL,
    "assetId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LessonTranscript_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LessonTranscript_assetId_key" ON "LessonTranscript"("assetId");

-- CreateIndex
CREATE INDEX "LessonTranscript_lessonBookingId_createdAt_idx" ON "LessonTranscript"("lessonBookingId", "createdAt");

-- AddForeignKey
ALTER TABLE "LessonTranscript" ADD CONSTRAINT "LessonTranscript_lessonBookingId_fkey" FOREIGN KEY ("lessonBookingId") REFERENCES "LessonBooking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LessonTranscript" ADD CONSTRAINT "LessonTranscript_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "ManagedAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
