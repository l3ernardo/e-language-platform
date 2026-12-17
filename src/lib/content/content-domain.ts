
import type {
  ContentStatus,
  ResourceSource,
  ResourceType,
} from "./content-types";

const contentTransitions: Record<
  ContentStatus,
  readonly ContentStatus[]
> = {
  DRAFT: ["PUBLISHED", "ARCHIVED"],
  PUBLISHED: ["ARCHIVED"],
  ARCHIVED: [],
};

const allowedResourceSources: Record<
  ResourceType,
  readonly ResourceSource[]
> = {
  TEXT: ["NATIVE"],
  DOCUMENT: ["FILE"],
  IMAGE: ["FILE"],
  AUDIO: ["FILE"],
  EXTERNAL_VIDEO: ["EXTERNAL"],
  EXTERNAL_ACTIVITY: ["EXTERNAL"],
  PRESENTATION: ["FILE", "EXTERNAL"],
  INTERACTIVE_HTML: ["FILE"],
};

export function canTransitionContentStatus(
  current: ContentStatus,
  next: ContentStatus,
): boolean {
  return contentTransitions[current].includes(next);
}

export function canEditContentVersion(
  status: ContentStatus,
): boolean {
  return status === "DRAFT";
}

export function canCreateNewCapsuleVersion(
  status: ContentStatus,
): boolean {
  return status === "PUBLISHED";
}

export function isContentAssignable(
  capsuleStatus: ContentStatus,
  versionStatus: ContentStatus,
): boolean {
  return (
    capsuleStatus === "PUBLISHED" &&
    versionStatus === "PUBLISHED"
  );
}

export function isResourceSourceAllowed(
  type: ResourceType,
  source: ResourceSource,
): boolean {
  return allowedResourceSources[type].includes(source);
}

export function supportsManagedFileDownload(
  source: ResourceSource,
): boolean {
  return source === "FILE";
}

export function isManagedFileDownloadPermitted(
  source: ResourceSource,
  allowDownload: boolean,
): boolean {
  return (
    supportsManagedFileDownload(source) &&
    allowDownload === true
  );
}

export function isValidVersionNumber(
  versionNumber: number,
): boolean {
  return (
    Number.isSafeInteger(versionNumber) &&
    versionNumber >= 1 &&
    versionNumber <= 2_147_483_647
  );
}

export function isValidResourcePosition(
  position: number,
): boolean {
  return (
    Number.isSafeInteger(position) &&
    position >= 0 &&
    position <= 2_147_483_647
  );
}
