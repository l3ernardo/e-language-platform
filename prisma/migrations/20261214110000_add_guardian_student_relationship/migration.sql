-- Create guardian-student relationship status.
CREATE TYPE "GuardianStudentStatus" AS ENUM ('ACTIVE', 'REVOKED');

-- Persist explicit parent-to-student authorization links.
CREATE TABLE "GuardianStudent" (
    "id" TEXT NOT NULL,
    "guardianUserId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "createdByTeacherId" TEXT NOT NULL,
    "status" "GuardianStudentStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GuardianStudent_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "GuardianStudent_guardianUserId_studentId_key"
    ON "GuardianStudent"("guardianUserId", "studentId");
CREATE INDEX "GuardianStudent_guardianUserId_status_idx"
    ON "GuardianStudent"("guardianUserId", "status");
CREATE INDEX "GuardianStudent_studentId_status_idx"
    ON "GuardianStudent"("studentId", "status");
CREATE INDEX "GuardianStudent_createdByTeacherId_idx"
    ON "GuardianStudent"("createdByTeacherId");

ALTER TABLE "GuardianStudent"
    ADD CONSTRAINT "GuardianStudent_guardianUserId_fkey"
    FOREIGN KEY ("guardianUserId") REFERENCES "user"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GuardianStudent"
    ADD CONSTRAINT "GuardianStudent_studentId_fkey"
    FOREIGN KEY ("studentId") REFERENCES "Student"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GuardianStudent"
    ADD CONSTRAINT "GuardianStudent_createdByTeacherId_fkey"
    FOREIGN KEY ("createdByTeacherId") REFERENCES "user"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
