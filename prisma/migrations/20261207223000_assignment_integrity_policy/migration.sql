BEGIN;

-- Task 011 Package A1
-- Database-level assignment eligibility for ownership and latest publication.

CREATE OR REPLACE FUNCTION assignment_validate_creation_policy()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    student_record RECORD;
    capsule_record RECORD;
    version_record RECORD;
    later_published_exists BOOLEAN;
BEGIN
    IF TG_OP <> 'INSERT' THEN
        RETURN NEW;
    END IF;

    SELECT "id", "teacherId", "status"
      INTO student_record
      FROM "Student"
     WHERE "id" = NEW."studentId"
       FOR SHARE;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Student does not exist'
            USING ERRCODE = '23503';
    END IF;

    IF student_record."status" <> 'ACTIVE'
       OR student_record."teacherId"
          IS DISTINCT FROM NEW."assignedByTeacherId"
    THEN
        RAISE EXCEPTION
            'Assignment requires an active teacher-owned student'
            USING ERRCODE = '23514';
    END IF;

    SELECT
        version."id",
        version."capsuleId",
        version."versionNumber",
        version."status" AS "versionStatus",
        capsule."ownerType",
        capsule."ownerId",
        capsule."status" AS "capsuleStatus"
      INTO version_record
      FROM "CapsuleVersion" version
      JOIN "LearningCapsule" capsule
        ON capsule."id" = version."capsuleId"
     WHERE version."id" = NEW."capsuleVersionId"
       FOR SHARE;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Pinned capsule version does not exist'
            USING ERRCODE = '23503';
    END IF;

    IF version_record."ownerType" <> 'TEACHER'
       OR version_record."ownerId"
          IS DISTINCT FROM NEW."assignedByTeacherId"
       OR version_record."capsuleStatus" <> 'PUBLISHED'
       OR version_record."versionStatus" <> 'PUBLISHED'
    THEN
        RAISE EXCEPTION
            'Only current teacher-owned published content can be assigned'
            USING ERRCODE = '23514';
    END IF;

    SELECT EXISTS (
        SELECT 1
          FROM "CapsuleVersion" later
         WHERE later."capsuleId" =
               version_record."capsuleId"
           AND later."status" = 'PUBLISHED'
           AND later."versionNumber" >
               version_record."versionNumber"
    )
    INTO later_published_exists;

    IF later_published_exists THEN
        RAISE EXCEPTION
            'Only the latest published capsule version can be assigned'
            USING ERRCODE = '23514';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER assignment_validate_creation_policy_trigger
BEFORE INSERT ON "StudentCapsuleAssignment"
FOR EACH ROW
EXECUTE FUNCTION assignment_validate_creation_policy();

COMMIT;
