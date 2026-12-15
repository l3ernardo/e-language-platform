import type {
  AssignmentEligibilityInput,
  AssignmentResource,
} from "@/modules/assignments/domain/assignment-types";

export function isSupportedAssignmentResource(
  resource: AssignmentResource,
): boolean {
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
      isSupportedAssignmentResource,
    )
  );
}
