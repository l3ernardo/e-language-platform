
import { describe, expect, it } from "vitest";

import {
  canCreateNewCapsuleVersion,
  canEditContentVersion,
  canTransitionContentStatus,
  isContentAssignable,
  isManagedFileDownloadPermitted,
  isResourceSourceAllowed,
  isValidResourcePosition,
  isValidVersionNumber,
  supportsManagedFileDownload,
} from "@/lib/content/content-domain";

import {
  CONTENT_STATUSES,
  RESOURCE_SOURCES,
  RESOURCE_TYPES,
} from "@/lib/content/content-types";

import type {
  ContentStatus,
  ResourceSource,
  ResourceType,
} from "@/lib/content/content-types";

describe("content lifecycle", () => {
  const allowedTransitions = new Set([
    "DRAFT:PUBLISHED",
    "DRAFT:ARCHIVED",
    "PUBLISHED:ARCHIVED",
  ]);

  const transitionCases = CONTENT_STATUSES.flatMap(
    (current) =>
      CONTENT_STATUSES.map((next) => ({
        current,
        next,
        expected: allowedTransitions.has(
          `${current}:${next}`,
        ),
      })),
  );

  it.each(transitionCases)(
    "$current -> $next returns $expected",
    ({ current, next, expected }) => {
      expect(
        canTransitionContentStatus(current, next),
      ).toBe(expected);
    },
  );
});

describe("capsule version immutability", () => {
  it.each([
    ["DRAFT", true],
    ["PUBLISHED", false],
    ["ARCHIVED", false],
  ] as const)(
    "editing %s returns %s",
    (status, expected) => {
      expect(
        canEditContentVersion(status),
      ).toBe(expected);
    },
  );

  it.each([
    ["DRAFT", false],
    ["PUBLISHED", true],
    ["ARCHIVED", false],
  ] as const)(
    "creating a new version from %s returns %s",
    (status, expected) => {
      expect(
        canCreateNewCapsuleVersion(status),
      ).toBe(expected);
    },
  );
});

describe("content assignment eligibility", () => {
  const assignmentCases = CONTENT_STATUSES.flatMap(
    (capsuleStatus) =>
      CONTENT_STATUSES.map((versionStatus) => ({
        capsuleStatus,
        versionStatus,
        expected:
          capsuleStatus === "PUBLISHED" &&
          versionStatus === "PUBLISHED",
      })),
  );

  it.each(assignmentCases)(
    "$capsuleStatus capsule with $versionStatus version returns $expected",
    ({
      capsuleStatus,
      versionStatus,
      expected,
    }) => {
      expect(
        isContentAssignable(
          capsuleStatus,
          versionStatus,
        ),
      ).toBe(expected);
    },
  );

  it("does not make an archived capsule available for new assignments", () => {
    expect(
      isContentAssignable(
        "ARCHIVED",
        "PUBLISHED",
      ),
    ).toBe(false);
  });

  it("does not allow assignment of a new draft version", () => {
    expect(
      isContentAssignable(
        "PUBLISHED",
        "DRAFT",
      ),
    ).toBe(false);
  });
});

describe("learning resource source compatibility", () => {
  const expectedSources: Record<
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

  const resourceCases = RESOURCE_TYPES.flatMap(
    (type) =>
      RESOURCE_SOURCES.map((source) => ({
        type,
        source,
        expected:
          expectedSources[type].includes(source),
      })),
  );

  it.each(resourceCases)(
    "$type with $source returns $expected",
    ({ type, source, expected }) => {
      expect(
        isResourceSourceAllowed(type, source),
      ).toBe(expected);
    },
  );
});

describe("managed resource download policy", () => {
  it.each([
    ["NATIVE", false],
    ["FILE", true],
    ["EXTERNAL", false],
  ] as const)(
    "%s supports managed downloads: %s",
    (source, expected) => {
      expect(
        supportsManagedFileDownload(source),
      ).toBe(expected);
    },
  );

  const downloadCases = RESOURCE_SOURCES.flatMap(
    (source) =>
      [true, false].map((allowDownload) => ({
        source,
        allowDownload,
        expected:
          source === "FILE" &&
          allowDownload,
      })),
  );

  it.each(downloadCases)(
    "$source download permission $allowDownload returns $expected",
    ({
      source,
      allowDownload,
      expected,
    }) => {
      expect(
        isManagedFileDownloadPermitted(
          source,
          allowDownload,
        ),
      ).toBe(expected);
    },
  );
});

describe("capsule version numbers", () => {
  it.each([
    1,
    2,
    100,
    2_147_483_647,
  ])("accepts version %s", (version) => {
    expect(
      isValidVersionNumber(version),
    ).toBe(true);
  });

  it.each([
    0,
    -1,
    1.5,
    NaN,
    Infinity,
    -Infinity,
    2_147_483_648,
  ])("rejects version %s", (version) => {
    expect(
      isValidVersionNumber(version),
    ).toBe(false);
  });
});

describe("learning resource ordering", () => {
  it.each([
    0,
    1,
    10,
    2_147_483_647,
  ])("accepts position %s", (position) => {
    expect(
      isValidResourcePosition(position),
    ).toBe(true);
  });

  it.each([
    -1,
    1.5,
    NaN,
    Infinity,
    -Infinity,
    2_147_483_648,
  ])("rejects position %s", (position) => {
    expect(
      isValidResourcePosition(position),
    ).toBe(false);
  });
});

describe("published content preservation", () => {
  it("requires a separate draft when changing published content", () => {
    const currentStatus: ContentStatus =
      "PUBLISHED";

    expect(
      canEditContentVersion(currentStatus),
    ).toBe(false);

    expect(
      canCreateNewCapsuleVersion(currentStatus),
    ).toBe(true);

    expect(
      canTransitionContentStatus(
        currentStatus,
        "DRAFT",
      ),
    ).toBe(false);
  });
});
