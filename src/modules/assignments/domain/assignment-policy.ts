import type {
  AssignmentEligibilityInput,
  AssignmentResource,
} from "@/modules/assignments/domain/assignment-types";

export type AssignmentResourcePolicy = { allowInteractiveHtml?: boolean; teacherId?: string };

export function isSupportedAssignmentResource(
  resource: AssignmentResource,
  policy: AssignmentResourcePolicy = {},
): boolean {
  if (resource.source === "FILE" && resource.type === "INTERACTIVE_HTML") {
    const asset = resource.asset;
    return Boolean(
      policy.allowInteractiveHtml && policy.teacherId &&
      resource.text === null && resource.url === null &&
      resource.assetId && asset && asset.id === resource.assetId &&
      asset.ownerType === "TEACHER" && asset.ownerId === policy.teacherId &&
      asset.status === "READY" && asset.resourceType === "INTERACTIVE_HTML" &&
      asset.contentType === "text/html" && asset.storageProvider === "local",
    );
  }

  if (
    resource.source === "NATIVE" &&
    resource.type === "TEXT"
  ) {
    return (
      resource.text !== null &&
      resource.text.trim().length > 0 &&
      resource.url === null
    );
  }

  if (resource.source !== "EXTERNAL") {
    return false;
  }

  if (
    resource.type !== "EXTERNAL_VIDEO" &&
    resource.type !== "EXTERNAL_ACTIVITY" &&
    resource.type !== "PRESENTATION"
  ) {
    return false;
  }

  if (
    resource.url === null ||
    resource.text !== null
  ) {
    return false;
  }

  try {
    const url = new URL(resource.url);
    return (
      url.protocol === "https:" &&
      url.username === "" &&
      url.password === "" &&
      url.port === ""
    );
  } catch {
    return false;
  }
}

export function isPublishedCapsuleAssignable(
  input: AssignmentEligibilityInput,
  policy: AssignmentResourcePolicy = {},
): boolean {
  return (
    input.capsuleOwnerType === "TEACHER" &&
    input.capsuleOwnerId === input.teacherId &&
    input.capsuleStatus === "PUBLISHED" &&
    input.latestPublishedVersionStatus === "PUBLISHED" &&
    input.latestPublishedVersionId !== null &&
    input.confirmedVersionId ===
      input.latestPublishedVersionId &&
    input.expectedCapsuleRevision ===
      input.capsuleRevision &&
    input.resources.length > 0 &&
    input.resources.every(
      (resource) => isSupportedAssignmentResource(resource, { ...policy, teacherId: input.teacherId }),
    )
  );
}
