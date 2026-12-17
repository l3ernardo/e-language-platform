BEGIN;
CREATE TYPE "LearningSessionEndReason" AS ENUM ('LEFT', 'EXPIRED');
CREATE TABLE "StudentLearningSession" (
  "id" TEXT NOT NULL,
  "assignmentId" TEXT NOT NULL,
  "resourceId" TEXT NOT NULL,
  "capsuleVersionId" TEXT NOT NULL,
  "startedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lastSeenAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "endedAt" TIMESTAMPTZ(3),
  "endReason" "LearningSessionEndReason",
  CONSTRAINT "StudentLearningSession_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "StudentLearningSession_assignment_version_fkey" FOREIGN KEY ("assignmentId", "capsuleVersionId") REFERENCES "StudentCapsuleAssignment"("id", "capsuleVersionId") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "StudentLearningSession_resource_version_fkey" FOREIGN KEY ("resourceId", "capsuleVersionId") REFERENCES "LearningResource"("id", "capsuleVersionId") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "StudentLearningSession_time_check" CHECK ("lastSeenAt" >= "startedAt" AND ("endedAt" IS NULL OR "endedAt" >= "lastSeenAt")),
  CONSTRAINT "StudentLearningSession_end_check" CHECK (("endedAt" IS NULL) = ("endReason" IS NULL))
);
CREATE INDEX "StudentLearningSession_assignmentId_resourceId_endedAt_idx" ON "StudentLearningSession"("assignmentId", "resourceId", "endedAt");
CREATE INDEX "StudentLearningSession_capsuleVersionId_idx" ON "StudentLearningSession"("capsuleVersionId");
CREATE INDEX "StudentLearningSession_resourceId_idx" ON "StudentLearningSession"("resourceId");
COMMIT;
