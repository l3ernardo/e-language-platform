BEGIN;

-- Task 011 Package A1
-- Student assignment and resource completion foundation.

CREATE TYPE "StudentCapsuleAssignmentStatus" AS ENUM ('ACTIVE', 'REVOKED');

CREATE TABLE "StudentCapsuleAssignment" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "assignedByTeacherId" TEXT NOT NULL,
    "capsuleVersionId" TEXT NOT NULL,
    "status" "StudentCapsuleAssignmentStatus" NOT NULL DEFAULT 'ACTIVE',
    "instructions" VARCHAR(5000),
    "dueDate" DATE,
    "assignedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMPTZ(3),
    "startedAt" TIMESTAMPTZ(3),
    "revision" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudentCapsuleAssignment_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "StudentCapsuleAssignment_revision_nonnegative"
        CHECK ("revision" >= 0),
    CONSTRAINT "StudentCapsuleAssignment_revocation_consistent"
        CHECK (
            ("status" = 'ACTIVE' AND "revokedAt" IS NULL)
            OR
            ("status" = 'REVOKED' AND "revokedAt" IS NOT NULL)
        )
);

CREATE TABLE "StudentResourceCompletion" (
    "assignmentId" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "capsuleVersionId" TEXT NOT NULL,
    "completedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudentResourceCompletion_pkey"
        PRIMARY KEY ("assignmentId", "resourceId")
);

CREATE UNIQUE INDEX "StudentCapsuleAssignment_id_capsuleVersionId_key"
ON "StudentCapsuleAssignment" ("id", "capsuleVersionId");

CREATE UNIQUE INDEX "LearningResource_id_capsuleVersionId_key"
ON "LearningResource" ("id", "capsuleVersionId");

CREATE UNIQUE INDEX "StudentCapsuleAssignment_single_active"
ON "StudentCapsuleAssignment" ("studentId", "capsuleVersionId")
WHERE "status" = 'ACTIVE';

CREATE INDEX "StudentCapsuleAssignment_assignedByTeacherId_status_idx"
ON "StudentCapsuleAssignment" ("assignedByTeacherId", "status");

CREATE INDEX "StudentCapsuleAssignment_studentId_status_idx"
ON "StudentCapsuleAssignment" ("studentId", "status");

CREATE INDEX "StudentCapsuleAssignment_capsuleVersionId_idx"
ON "StudentCapsuleAssignment" ("capsuleVersionId");

CREATE INDEX "StudentCapsuleAssignment_studentId_dueDate_idx"
ON "StudentCapsuleAssignment" ("studentId", "dueDate");

CREATE INDEX "StudentResourceCompletion_capsuleVersionId_idx"
ON "StudentResourceCompletion" ("capsuleVersionId");

CREATE INDEX "StudentResourceCompletion_resourceId_idx"
ON "StudentResourceCompletion" ("resourceId");

ALTER TABLE "StudentCapsuleAssignment"
ADD CONSTRAINT "StudentCapsuleAssignment_studentId_fkey"
FOREIGN KEY ("studentId") REFERENCES "Student"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "StudentCapsuleAssignment"
ADD CONSTRAINT "StudentCapsuleAssignment_assignedByTeacherId_fkey"
FOREIGN KEY ("assignedByTeacherId") REFERENCES "user"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "StudentCapsuleAssignment"
ADD CONSTRAINT "StudentCapsuleAssignment_capsuleVersionId_fkey"
FOREIGN KEY ("capsuleVersionId") REFERENCES "CapsuleVersion"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "StudentResourceCompletion"
ADD CONSTRAINT "StudentResourceCompletion_assignment_version_fkey"
FOREIGN KEY ("assignmentId", "capsuleVersionId")
REFERENCES "StudentCapsuleAssignment" ("id", "capsuleVersionId")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "StudentResourceCompletion"
ADD CONSTRAINT "StudentResourceCompletion_resource_version_fkey"
FOREIGN KEY ("resourceId", "capsuleVersionId")
REFERENCES "LearningResource" ("id", "capsuleVersionId")
ON DELETE RESTRICT ON UPDATE CASCADE;

-- Assignment lifecycle and identity protection.
CREATE OR REPLACE FUNCTION assignment_protect_assignment()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW."id" IS DISTINCT FROM OLD."id"
       OR NEW."studentId" IS DISTINCT FROM OLD."studentId"
       OR NEW."assignedByTeacherId" IS DISTINCT FROM OLD."assignedByTeacherId"
       OR NEW."capsuleVersionId" IS DISTINCT FROM OLD."capsuleVersionId"
       OR NEW."assignedAt" IS DISTINCT FROM OLD."assignedAt"
       OR NEW."createdAt" IS DISTINCT FROM OLD."createdAt"
    THEN
        RAISE EXCEPTION
            'Assignment identity cannot be changed'
            USING ERRCODE = '23514';
    END IF;

    IF OLD."status" = 'REVOKED'
       AND NEW."status" IS DISTINCT FROM OLD."status"
    THEN
        RAISE EXCEPTION
            'Revoked assignments cannot become active'
            USING ERRCODE = '23514';
    END IF;

    IF OLD."status" = 'ACTIVE'
       AND NEW."status" = 'REVOKED'
       AND NEW."revokedAt" IS NULL
    THEN
        RAISE EXCEPTION
            'Revocation requires a timestamp'
            USING ERRCODE = '23514';
    END IF;

    IF OLD."status" = 'REVOKED'
       AND NEW."revokedAt" IS DISTINCT FROM OLD."revokedAt"
    THEN
        RAISE EXCEPTION
            'Revocation timestamps are immutable'
            USING ERRCODE = '23514';
    END IF;

    IF NEW."status" = 'ACTIVE'
       AND NEW."revokedAt" IS NOT NULL
    THEN
        RAISE EXCEPTION
            'Active assignments cannot have a revocation timestamp'
            USING ERRCODE = '23514';
    END IF;

    IF OLD."startedAt" IS NOT NULL
       AND NEW."startedAt" IS DISTINCT FROM OLD."startedAt"
    THEN
        RAISE EXCEPTION
            'Assignment start timestamps are immutable'
            USING ERRCODE = '23514';
    END IF;

    IF OLD."status" = 'REVOKED'
       AND (
           NEW."instructions" IS DISTINCT FROM OLD."instructions"
           OR NEW."dueDate" IS DISTINCT FROM OLD."dueDate"
       )
    THEN
        RAISE EXCEPTION
            'Revoked assignment metadata is immutable'
            USING ERRCODE = '23514';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER assignment_protect_assignment_trigger
BEFORE UPDATE ON "StudentCapsuleAssignment"
FOR EACH ROW
EXECUTE FUNCTION assignment_protect_assignment();

CREATE OR REPLACE FUNCTION assignment_protect_assignment_history()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION
        'Assignment history cannot be deleted'
        USING ERRCODE = '23514';
END;
$$;

CREATE TRIGGER assignment_protect_assignment_delete_trigger
BEFORE DELETE ON "StudentCapsuleAssignment"
FOR EACH ROW
EXECUTE FUNCTION assignment_protect_assignment_history();

-- Completion lifecycle and cross-version protection.
CREATE OR REPLACE FUNCTION assignment_validate_completion()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    assignment_record RECORD;
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF NEW."assignmentId" IS DISTINCT FROM OLD."assignmentId"
           OR NEW."resourceId" IS DISTINCT FROM OLD."resourceId"
           OR NEW."capsuleVersionId" IS DISTINCT FROM OLD."capsuleVersionId"
           OR NEW."completedAt" IS DISTINCT FROM OLD."completedAt"
        THEN
            RAISE EXCEPTION
                'Resource completion records are immutable'
                USING ERRCODE = '23514';
        END IF;
    END IF;

    SELECT "status", "capsuleVersionId", "startedAt"
      INTO assignment_record
      FROM "StudentCapsuleAssignment"
     WHERE "id" = NEW."assignmentId"
       FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Assignment does not exist'
            USING ERRCODE = '23503';
    END IF;

    IF assignment_record."status" <> 'ACTIVE' THEN
        RAISE EXCEPTION
            'Resource completion requires an active assignment'
            USING ERRCODE = '23514';
    END IF;

    IF assignment_record."startedAt" IS NULL THEN
        RAISE EXCEPTION
            'Assignment must be started before resource completion'
            USING ERRCODE = '23514';
    END IF;

    IF assignment_record."capsuleVersionId"
       IS DISTINCT FROM NEW."capsuleVersionId"
    THEN
        RAISE EXCEPTION
            'Completion version does not match the assignment'
            USING ERRCODE = '23514';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER assignment_validate_completion_trigger
BEFORE INSERT OR UPDATE ON "StudentResourceCompletion"
FOR EACH ROW
EXECUTE FUNCTION assignment_validate_completion();

CREATE OR REPLACE FUNCTION assignment_protect_completion_history()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION
        'Resource completion history is immutable'
        USING ERRCODE = '23514';
END;
$$;

CREATE TRIGGER assignment_protect_completion_delete_trigger
BEFORE DELETE ON "StudentResourceCompletion"
FOR EACH ROW
EXECUTE FUNCTION assignment_protect_completion_history();

-- Preserve every resource in an assigned pinned version.
CREATE OR REPLACE FUNCTION assignment_protect_assigned_resource()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    assigned_exists BOOLEAN;
BEGIN
    SELECT EXISTS (
        SELECT 1
          FROM "StudentCapsuleAssignment" assignment
         WHERE assignment."capsuleVersionId" = OLD."capsuleVersionId"
    )
    INTO assigned_exists;

    IF assigned_exists THEN
        RAISE EXCEPTION
            'Resources in assigned capsule versions cannot be deleted'
            USING ERRCODE = '23514';
    END IF;

    RETURN OLD;
END;
$$;

CREATE TRIGGER assignment_protect_assigned_resource_trigger
BEFORE DELETE ON "LearningResource"
FOR EACH ROW
EXECUTE FUNCTION assignment_protect_assigned_resource();

-- Preserve pinned versions and their historical assignments.
CREATE OR REPLACE FUNCTION assignment_protect_assigned_version()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    assigned_exists BOOLEAN;
BEGIN
    SELECT EXISTS (
        SELECT 1
          FROM "StudentCapsuleAssignment" assignment
         WHERE assignment."capsuleVersionId" = OLD."id"
    )
    INTO assigned_exists;

    IF assigned_exists THEN
        RAISE EXCEPTION
            'Assigned capsule versions cannot be deleted'
            USING ERRCODE = '23514';
    END IF;

    RETURN OLD;
END;
$$;

CREATE TRIGGER assignment_protect_assigned_version_trigger
BEFORE DELETE ON "CapsuleVersion"
FOR EACH ROW
EXECUTE FUNCTION assignment_protect_assigned_version();

COMMIT;
