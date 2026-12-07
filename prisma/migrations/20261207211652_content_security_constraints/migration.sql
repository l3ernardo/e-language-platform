
BEGIN;

-- Task 010.14
-- Content Library database integrity constraints.

-- =====================================================
-- 1. Preserve published capsule versions
-- =====================================================

CREATE OR REPLACE FUNCTION content_protect_published_version()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    IF OLD."status" = 'PUBLISHED' THEN
        RAISE EXCEPTION
            'Published capsule versions are immutable'
            USING ERRCODE = '23514';
    END IF;

    IF OLD."status" = 'ARCHIVED' THEN
        RAISE EXCEPTION
            'Archived capsule versions are immutable'
            USING ERRCODE = '23514';
    END IF;

    IF NEW."id" IS DISTINCT FROM OLD."id"
       OR NEW."capsuleId" IS DISTINCT FROM OLD."capsuleId"
       OR NEW."versionNumber" IS DISTINCT FROM OLD."versionNumber"
    THEN
        RAISE EXCEPTION
            'Capsule version identity cannot be changed'
            USING ERRCODE = '23514';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER content_protect_published_version_trigger
BEFORE UPDATE ON "CapsuleVersion"
FOR EACH ROW
EXECUTE FUNCTION content_protect_published_version();


-- =====================================================
-- 2. Preserve resource contents in retained versions
-- =====================================================

CREATE OR REPLACE FUNCTION content_protect_version_resources()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    parent_status "ContentStatus";
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF NEW."capsuleVersionId"
           IS DISTINCT FROM OLD."capsuleVersionId"
        THEN
            RAISE EXCEPTION
                'Resource version identity cannot be changed'
                USING ERRCODE = '23514';
        END IF;
    END IF;

    SELECT "status"
      INTO parent_status
      FROM "CapsuleVersion"
     WHERE "id" = NEW."capsuleVersionId"
       FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Parent capsule version does not exist'
            USING ERRCODE = '23503';
    END IF;

    IF parent_status <> 'DRAFT' THEN
        RAISE EXCEPTION
            'Resources in retained versions cannot be modified'
            USING ERRCODE = '23514';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER content_protect_version_resources_trigger
BEFORE INSERT OR UPDATE ON "LearningResource"
FOR EACH ROW
EXECUTE FUNCTION content_protect_version_resources();


-- =====================================================
-- 3. Prevent invalid asset references
-- =====================================================

CREATE OR REPLACE FUNCTION content_validate_asset_reference()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    asset_record RECORD;
    capsule_record RECORD;
BEGIN
    IF NEW."source" <> 'FILE' THEN
        RETURN NEW;
    END IF;

    SELECT
        asset."ownerId",
        asset."ownerType",
        asset."status",
        asset."resourceType"
      INTO asset_record
      FROM "ManagedAsset" asset
     WHERE asset."id" = NEW."assetId"
       FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Referenced asset does not exist'
            USING ERRCODE = '23503';
    END IF;

    SELECT
        capsule."ownerId",
        capsule."ownerType"
      INTO capsule_record
      FROM "LearningCapsule" capsule
      JOIN "CapsuleVersion" version
        ON version."capsuleId" = capsule."id"
     WHERE version."id" = NEW."capsuleVersionId";

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Resource capsule does not exist'
            USING ERRCODE = '23503';
    END IF;

    IF asset_record."ownerId"
       IS DISTINCT FROM capsule_record."ownerId"
       OR asset_record."ownerType"
       IS DISTINCT FROM capsule_record."ownerType"
    THEN
        RAISE EXCEPTION
            'Cross-owner asset references are prohibited'
            USING ERRCODE = '23514';
    END IF;

    IF asset_record."status" <> 'READY' THEN
        RAISE EXCEPTION
            'Referenced asset is not ready'
            USING ERRCODE = '23514';
    END IF;

    IF asset_record."resourceType"
       IS DISTINCT FROM NEW."type"
    THEN
        RAISE EXCEPTION
            'Asset resource type does not match'
            USING ERRCODE = '23514';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER content_validate_asset_reference_trigger
BEFORE INSERT OR UPDATE ON "LearningResource"
FOR EACH ROW
EXECUTE FUNCTION content_validate_asset_reference();


-- =====================================================
-- 4. Protect referenced assets
-- =====================================================

CREATE OR REPLACE FUNCTION content_protect_managed_asset()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    reference_exists BOOLEAN;
BEGIN
    IF NEW."id" IS DISTINCT FROM OLD."id"
       OR NEW."ownerId" IS DISTINCT FROM OLD."ownerId"
       OR NEW."ownerType" IS DISTINCT FROM OLD."ownerType"
       OR NEW."authorId" IS DISTINCT FROM OLD."authorId"
       OR NEW."storageProvider" IS DISTINCT FROM OLD."storageProvider"
       OR NEW."storageKey" IS DISTINCT FROM OLD."storageKey"
       OR NEW."resourceType" IS DISTINCT FROM OLD."resourceType"
       OR NEW."contentType" IS DISTINCT FROM OLD."contentType"
       OR NEW."sizeBytes" IS DISTINCT FROM OLD."sizeBytes"
       OR NEW."checksumSha256" IS DISTINCT FROM OLD."checksumSha256"
       OR NEW."originalFilename" IS DISTINCT FROM OLD."originalFilename"
    THEN
        RAISE EXCEPTION
            'Managed asset identity and binary metadata are immutable'
            USING ERRCODE = '23514';
    END IF;

    IF NEW."status" IS DISTINCT FROM OLD."status" THEN
        IF NOT (
            (OLD."status" = 'PENDING'
             AND NEW."status" IN ('READY', 'FAILED'))

            OR

            (OLD."status" IN ('READY', 'FAILED')
             AND NEW."status" = 'DELETING')

            OR

            (OLD."status" = 'DELETING'
             AND NEW."status" = 'DELETED')
        ) THEN
            RAISE EXCEPTION
                'Invalid managed asset status transition'
                USING ERRCODE = '23514';
        END IF;
    END IF;

    IF NEW."status" <> 'READY' THEN
        SELECT EXISTS (
            SELECT 1
              FROM "LearningResource"
             WHERE "assetId" = OLD."id"
        )
        INTO reference_exists;

        IF reference_exists THEN
            RAISE EXCEPTION
                'Referenced managed assets must remain ready'
                USING ERRCODE = '23514';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER content_protect_managed_asset_trigger
BEFORE UPDATE ON "ManagedAsset"
FOR EACH ROW
EXECUTE FUNCTION content_protect_managed_asset();


-- =====================================================
-- 5. Protect Content Pack membership ownership
-- =====================================================

CREATE OR REPLACE FUNCTION content_validate_pack_membership()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    pack_record RECORD;
    capsule_record RECORD;
BEGIN
    SELECT
        "ownerId",
        "ownerType",
        "status"
      INTO pack_record
      FROM "ContentPack"
     WHERE "id" = NEW."contentPackId"
       FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Content Pack does not exist'
            USING ERRCODE = '23503';
    END IF;

    SELECT
        "ownerId",
        "ownerType",
        "status"
      INTO capsule_record
      FROM "LearningCapsule"
     WHERE "id" = NEW."capsuleId"
       FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Learning Capsule does not exist'
            USING ERRCODE = '23503';
    END IF;

    IF pack_record."ownerId"
       IS DISTINCT FROM capsule_record."ownerId"
       OR pack_record."ownerType"
       IS DISTINCT FROM capsule_record."ownerType"
    THEN
        RAISE EXCEPTION
            'Cross-owner Content Pack memberships are prohibited'
            USING ERRCODE = '23514';
    END IF;

    IF TG_OP = 'UPDATE' THEN
        IF NEW."contentPackId"
           IS DISTINCT FROM OLD."contentPackId"
           OR NEW."capsuleId"
           IS DISTINCT FROM OLD."capsuleId"
        THEN
            RAISE EXCEPTION
                'Content Pack membership identity cannot be modified'
                USING ERRCODE = '23514';
        END IF;
    END IF;

    -- Allow idempotent insertion attempts for existing
    -- memberships, including retained archived packs.
    IF pack_record."status" = 'ARCHIVED'
       OR capsule_record."status" = 'ARCHIVED'
    THEN
        IF NOT EXISTS (
            SELECT 1
              FROM "ContentPackMembership"
             WHERE "contentPackId" = NEW."contentPackId"
               AND "capsuleId" = NEW."capsuleId"
        ) THEN
            RAISE EXCEPTION
                'Archived content cannot receive new memberships'
                USING ERRCODE = '23514';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER content_validate_pack_membership_trigger
BEFORE INSERT OR UPDATE ON "ContentPackMembership"
FOR EACH ROW
EXECUTE FUNCTION content_validate_pack_membership();


-- =====================================================
-- 6. Protect capsule ownership
-- =====================================================

CREATE OR REPLACE FUNCTION content_protect_owner_identity()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW."id" IS DISTINCT FROM OLD."id"
       OR NEW."ownerId" IS DISTINCT FROM OLD."ownerId"
       OR NEW."ownerType" IS DISTINCT FROM OLD."ownerType"
       OR NEW."authorId" IS DISTINCT FROM OLD."authorId"
    THEN
        RAISE EXCEPTION
            'Content ownership identity cannot be changed'
            USING ERRCODE = '23514';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER content_protect_capsule_owner_trigger
BEFORE UPDATE ON "LearningCapsule"
FOR EACH ROW
EXECUTE FUNCTION content_protect_owner_identity();

CREATE TRIGGER content_protect_pack_owner_trigger
BEFORE UPDATE ON "ContentPack"
FOR EACH ROW
EXECUTE FUNCTION content_protect_owner_identity();

COMMIT;
