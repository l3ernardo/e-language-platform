-- CreateEnum
CREATE TYPE "ContentStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ContentOwnerType" AS ENUM ('TEACHER', 'SCHOOL');

-- CreateEnum
CREATE TYPE "ResourceType" AS ENUM ('TEXT', 'DOCUMENT', 'IMAGE', 'AUDIO', 'EXTERNAL_VIDEO', 'EXTERNAL_ACTIVITY', 'PRESENTATION');

-- CreateEnum
CREATE TYPE "ResourceSource" AS ENUM ('NATIVE', 'FILE', 'EXTERNAL');

-- CreateEnum
CREATE TYPE "AssetStatus" AS ENUM ('PENDING', 'READY', 'FAILED', 'DELETING', 'DELETED');

-- CreateTable
CREATE TABLE "ContentPack" (
    "id" TEXT NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "description" TEXT,
    "ownerType" "ContentOwnerType" NOT NULL DEFAULT 'TEACHER',
    "ownerId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
    "revision" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContentPack_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LearningCapsule" (
    "id" TEXT NOT NULL,
    "ownerType" "ContentOwnerType" NOT NULL DEFAULT 'TEACHER',
    "ownerId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
    "revision" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LearningCapsule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContentPackMembership" (
    "contentPackId" TEXT NOT NULL,
    "capsuleId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContentPackMembership_pkey" PRIMARY KEY ("contentPackId","capsuleId")
);

-- CreateTable
CREATE TABLE "CapsuleVersion" (
    "id" TEXT NOT NULL,
    "capsuleId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "description" TEXT,
    "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "publishedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CapsuleVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LearningResource" (
    "id" TEXT NOT NULL,
    "capsuleVersionId" TEXT NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "description" TEXT,
    "type" "ResourceType" NOT NULL,
    "source" "ResourceSource" NOT NULL,
    "position" INTEGER NOT NULL,
    "allowDownload" BOOLEAN NOT NULL DEFAULT false,
    "text" TEXT,
    "url" TEXT,
    "assetId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LearningResource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ManagedAsset" (
    "id" TEXT NOT NULL,
    "ownerType" "ContentOwnerType" NOT NULL DEFAULT 'TEACHER',
    "ownerId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "storageProvider" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "originalFilename" VARCHAR(200) NOT NULL,
    "resourceType" "ResourceType" NOT NULL,
    "contentType" VARCHAR(200) NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "checksumSha256" VARCHAR(64) NOT NULL,
    "status" "AssetStatus" NOT NULL DEFAULT 'PENDING',
    "revision" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ManagedAsset_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ContentPack_ownerId_status_idx" ON "ContentPack"("ownerId", "status");

-- CreateIndex
CREATE INDEX "ContentPack_authorId_idx" ON "ContentPack"("authorId");

-- CreateIndex
CREATE INDEX "LearningCapsule_ownerId_status_idx" ON "LearningCapsule"("ownerId", "status");

-- CreateIndex
CREATE INDEX "LearningCapsule_authorId_idx" ON "LearningCapsule"("authorId");

-- CreateIndex
CREATE INDEX "ContentPackMembership_capsuleId_idx" ON "ContentPackMembership"("capsuleId");

-- CreateIndex
CREATE INDEX "CapsuleVersion_capsuleId_status_idx" ON "CapsuleVersion"("capsuleId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "CapsuleVersion_capsuleId_versionNumber_key" ON "CapsuleVersion"("capsuleId", "versionNumber");

-- CreateIndex
CREATE INDEX "LearningResource_assetId_idx" ON "LearningResource"("assetId");

-- CreateIndex
CREATE INDEX "LearningResource_type_idx" ON "LearningResource"("type");

-- CreateIndex
CREATE UNIQUE INDEX "LearningResource_capsuleVersionId_position_key" ON "LearningResource"("capsuleVersionId", "position");

-- CreateIndex
CREATE INDEX "ManagedAsset_ownerId_status_idx" ON "ManagedAsset"("ownerId", "status");

-- CreateIndex
CREATE INDEX "ManagedAsset_authorId_idx" ON "ManagedAsset"("authorId");

-- CreateIndex
CREATE UNIQUE INDEX "ManagedAsset_storageProvider_storageKey_key" ON "ManagedAsset"("storageProvider", "storageKey");

-- AddForeignKey
ALTER TABLE "ContentPack" ADD CONSTRAINT "ContentPack_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentPack" ADD CONSTRAINT "ContentPack_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearningCapsule" ADD CONSTRAINT "LearningCapsule_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearningCapsule" ADD CONSTRAINT "LearningCapsule_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentPackMembership" ADD CONSTRAINT "ContentPackMembership_contentPackId_fkey" FOREIGN KEY ("contentPackId") REFERENCES "ContentPack"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentPackMembership" ADD CONSTRAINT "ContentPackMembership_capsuleId_fkey" FOREIGN KEY ("capsuleId") REFERENCES "LearningCapsule"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CapsuleVersion" ADD CONSTRAINT "CapsuleVersion_capsuleId_fkey" FOREIGN KEY ("capsuleId") REFERENCES "LearningCapsule"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearningResource" ADD CONSTRAINT "LearningResource_capsuleVersionId_fkey" FOREIGN KEY ("capsuleVersionId") REFERENCES "CapsuleVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearningResource" ADD CONSTRAINT "LearningResource_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "ManagedAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ManagedAsset" ADD CONSTRAINT "ManagedAsset_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ManagedAsset" ADD CONSTRAINT "ManagedAsset_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Task 010: domain-level database invariants

CREATE UNIQUE INDEX "CapsuleVersion_single_active_draft"
ON "CapsuleVersion" ("capsuleId")
WHERE "status" = 'DRAFT';

ALTER TABLE "ContentPack"
ADD CONSTRAINT "ContentPack_revision_nonnegative"
CHECK ("revision" >= 0);

ALTER TABLE "LearningCapsule"
ADD CONSTRAINT "LearningCapsule_revision_nonnegative"
CHECK ("revision" >= 0);

ALTER TABLE "CapsuleVersion"
ADD CONSTRAINT "CapsuleVersion_number_positive"
CHECK ("versionNumber" >= 1);

ALTER TABLE "CapsuleVersion"
ADD CONSTRAINT "CapsuleVersion_publication_timestamp"
CHECK (
  ("status" = 'DRAFT' AND "publishedAt" IS NULL)
  OR
  ("status" = 'PUBLISHED' AND "publishedAt" IS NOT NULL)
  OR
  "status" = 'ARCHIVED'
);

ALTER TABLE "CapsuleVersion"
ADD CONSTRAINT "CapsuleVersion_metadata_object"
CHECK (jsonb_typeof("metadata") = 'object');

ALTER TABLE "LearningResource"
ADD CONSTRAINT "LearningResource_position_nonnegative"
CHECK ("position" >= 0);

ALTER TABLE "LearningResource"
ADD CONSTRAINT "LearningResource_payload_consistency"
CHECK (
  (
    "source" = 'NATIVE'
    AND "type" = 'TEXT'
    AND "text" IS NOT NULL
    AND length(btrim("text")) > 0
    AND "url" IS NULL
    AND "assetId" IS NULL
    AND "allowDownload" = false
  )
  OR
  (
    "source" = 'EXTERNAL'
    AND "type" IN (
      'EXTERNAL_VIDEO',
      'EXTERNAL_ACTIVITY',
      'PRESENTATION'
    )
    AND "url" IS NOT NULL
    AND "url" LIKE 'https://%'
    AND "text" IS NULL
    AND "assetId" IS NULL
    AND "allowDownload" = false
  )
  OR
  (
    "source" = 'FILE'
    AND "type" IN (
      'DOCUMENT',
      'IMAGE',
      'AUDIO',
      'PRESENTATION'
    )
    AND "assetId" IS NOT NULL
    AND "text" IS NULL
    AND "url" IS NULL
  )
);

ALTER TABLE "ManagedAsset"
ADD CONSTRAINT "ManagedAsset_size_positive"
CHECK ("sizeBytes" > 0);

ALTER TABLE "ManagedAsset"
ADD CONSTRAINT "ManagedAsset_revision_nonnegative"
CHECK ("revision" >= 0);

ALTER TABLE "ManagedAsset"
ADD CONSTRAINT "ManagedAsset_sha256_format"
CHECK ("checksumSha256" ~ '^[0-9a-f]{64}$');

ALTER TABLE "ManagedAsset"
ADD CONSTRAINT "ManagedAsset_resource_type"
CHECK (
  "resourceType" IN (
    'DOCUMENT',
    'IMAGE',
    'AUDIO',
    'PRESENTATION'
  )
);

-- Teacher-owned content only for the pilot.
-- SCHOOL ownership requires a future ownership migration.

ALTER TABLE "ContentPack"
ADD CONSTRAINT "ContentPack_supported_owner_type"
CHECK ("ownerType" = 'TEACHER');

ALTER TABLE "LearningCapsule"
ADD CONSTRAINT "LearningCapsule_supported_owner_type"
CHECK ("ownerType" = 'TEACHER');

ALTER TABLE "ManagedAsset"
ADD CONSTRAINT "ManagedAsset_supported_owner_type"
CHECK ("ownerType" = 'TEACHER');
