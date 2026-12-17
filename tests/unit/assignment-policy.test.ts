import { describe, expect, it } from "vitest";

import {
  isPublishedCapsuleAssignable,
  isSupportedAssignmentResource,
} from "@/modules/assignments/domain/assignment-policy";

const nativeResource = {
  id: "550e8400-e29b-41d4-a716-446655440001",
  capsuleVersionId:
    "550e8400-e29b-41d4-a716-446655440002",
  type: "TEXT" as const,
  source: "NATIVE" as const,
  text: "Learning text",
  url: null,
};

const eligibilityBase = {
  capsuleId:
    "550e8400-e29b-41d4-a716-446655440010",
  capsuleOwnerType: "TEACHER" as const,
  capsuleOwnerId:
    "550e8400-e29b-41d4-a716-446655440011",
  capsuleStatus: "PUBLISHED" as const,
  teacherId:
    "550e8400-e29b-41d4-a716-446655440011",
  confirmedVersionId:
    "550e8400-e29b-41d4-a716-446655440002",
  expectedCapsuleRevision: 3,
  capsuleRevision: 3,
  latestPublishedVersionId:
    "550e8400-e29b-41d4-a716-446655440002",
  latestPublishedVersionStatus:
    "PUBLISHED" as const,
  resources: [nativeResource],
};

describe("assignment eligibility policy", () => {
  it("accepts a supported native resource", () => {
    expect(
      isSupportedAssignmentResource(
        nativeResource,
      ),
    ).toBe(true);
  });

  it("rejects managed file resources", () => {
    expect(
      isSupportedAssignmentResource({
        ...nativeResource,
        type: "DOCUMENT",
        source: "FILE",
        text: null,
      }),
    ).toBe(false);
  });

  it("rejects arbitrary or non-HTTPS external URLs", () => {
    expect(
      isSupportedAssignmentResource({
        ...nativeResource,
        type: "EXTERNAL_VIDEO",
        source: "EXTERNAL",
        text: null,
        url: "http://example.com/video",
      }),
    ).toBe(false);
  });

  it("accepts a valid HTTPS external resource", () => {
    expect(
      isSupportedAssignmentResource({
        ...nativeResource,
        type: "EXTERNAL_ACTIVITY",
        source: "EXTERNAL",
        text: null,
        url: "https://example.com/activity",
      }),
    ).toBe(true);
  });

  it("accepts the latest eligible published version", () => {
    expect(
      isPublishedCapsuleAssignable(
        eligibilityBase,
      ),
    ).toBe(true);
  });

  it("rejects stale version and revision confirmation", () => {
    expect(
      isPublishedCapsuleAssignable({
        ...eligibilityBase,
        confirmedVersionId:
          "550e8400-e29b-41d4-a716-446655440099",
      }),
    ).toBe(false);
  });

  it("rejects archived capsules", () => {
    expect(
      isPublishedCapsuleAssignable({
        ...eligibilityBase,
        capsuleStatus: "ARCHIVED",
      }),
    ).toBe(false);
  });

  it("rejects unsupported resources without fallback", () => {
    expect(
      isPublishedCapsuleAssignable({
        ...eligibilityBase,
        resources: [
          nativeResource,
          {
            ...nativeResource,
            id:
              "550e8400-e29b-41d4-a716-446655440003",
            type: "DOCUMENT",
            source: "FILE",
            text: null,
          },
        ],
      }),
    ).toBe(false);
  });

  it("rejects empty capsules", () => {
    expect(
      isPublishedCapsuleAssignable({
        ...eligibilityBase,
        resources: [],
      }),
    ).toBe(false);
  });
});

describe("interactive HTML assignment eligibility", () => {
  const teacherId = eligibilityBase.teacherId;
  const asset = { id: "asset-1", ownerType: "TEACHER" as const, ownerId: teacherId, status: "READY", resourceType: "INTERACTIVE_HTML", contentType: "text/html", storageProvider: "local" };
  const resource = { ...nativeResource, type: "INTERACTIVE_HTML" as const, source: "FILE" as const, text: null, assetId: asset.id, asset };
  const policy = { allowInteractiveHtml: true, teacherId };
  it("is disabled by default", () => expect(isSupportedAssignmentResource(resource)).toBe(false));
  it("accepts a ready teacher-owned HTML asset when enabled", () => {
    expect(isSupportedAssignmentResource(resource, policy)).toBe(true);
    expect(isPublishedCapsuleAssignable({ ...eligibilityBase, resources: [resource] }, policy)).toBe(true);
  });
  it.each([
    { status: "FAILED" },
    { ownerId: "another-teacher" },
    { ownerType: "SCHOOL" as const },
    { resourceType: "DOCUMENT" },
    { contentType: "application/pdf" },
    { storageProvider: "remote" },
    { id: "different-asset" },
  ])("rejects incompatible asset metadata %o", (override) => {
    expect(isSupportedAssignmentResource({ ...resource, asset: { ...asset, ...override } }, policy)).toBe(false);
  });
  it("rejects missing asset or reference", () => {
    expect(isSupportedAssignmentResource({ ...resource, asset: null }, policy)).toBe(false);
    expect(isSupportedAssignmentResource({ ...resource, assetId: null }, policy)).toBe(false);
  });
});
