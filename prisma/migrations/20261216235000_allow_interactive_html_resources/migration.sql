
BEGIN;

-- Allow interactive HTML as a managed learning resource.
-- Native and external resource rules remain unchanged.

ALTER TABLE "LearningResource"
DROP CONSTRAINT "LearningResource_payload_consistency";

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
      'PRESENTATION',
      'INTERACTIVE_HTML'
    )
    AND "assetId" IS NOT NULL
    AND "text" IS NULL
    AND "url" IS NULL
  )
);

-- Allow interactive HTML in managed asset storage.

ALTER TABLE "ManagedAsset"
DROP CONSTRAINT "ManagedAsset_resource_type";

ALTER TABLE "ManagedAsset"
ADD CONSTRAINT "ManagedAsset_resource_type"
CHECK (
  "resourceType" IN (
    'DOCUMENT',
    'IMAGE',
    'AUDIO',
    'PRESENTATION',
    'INTERACTIVE_HTML'
  )
);

COMMIT;
