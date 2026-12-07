
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
  revalidatePath: vi.fn(),

  createContentPack: vi.fn(),
  updateContentPack: vi.fn(),
  archiveContentPack: vi.fn(),

  createCapsuleDraft: vi.fn(),
  saveCapsuleDraft: vi.fn(),
  openNewCapsuleVersion: vi.fn(),
  publishCapsuleVersion: vi.fn(),
  archiveLearningCapsule: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: mocks.revalidatePath,
}));

vi.mock(
  "@/lib/content/content-pack-service",
  () => ({
    createContentPack: mocks.createContentPack,
    updateContentPack: mocks.updateContentPack,
    archiveContentPack: mocks.archiveContentPack,
  }),
);

vi.mock(
  "@/lib/content/capsule-service",
  () => ({
    createCapsuleDraft: mocks.createCapsuleDraft,
    saveCapsuleDraft: mocks.saveCapsuleDraft,
    openNewCapsuleVersion:
      mocks.openNewCapsuleVersion,
    publishCapsuleVersion:
      mocks.publishCapsuleVersion,
    archiveLearningCapsule:
      mocks.archiveLearningCapsule,
  }),
);

import {
  createContentPackAction,
  updateContentPackAction,
  archiveContentPackAction,
  createCapsuleDraftAction,
  saveCapsuleDraftAction,
  openNewCapsuleVersionAction,
  publishCapsuleVersionAction,
  archiveLearningCapsuleAction,
} from "@/app/teacher/content/actions";

const capsuleId =
  "550e8400-e29b-41d4-a716-446655440001";

const versionId =
  "550e8400-e29b-41d4-a716-446655440002";

const packId =
  "550e8400-e29b-41d4-a716-446655440003";

const input = {
  capsuleId,
  capsuleVersionId: versionId,
  revision: 0,
};

const mutationResult = {
  success: true as const,

  data: {
    capsuleId,
    capsuleVersionId: versionId,
    revision: 1,
    versionNumber: 1,
  },
};

const archiveResult = {
  success: true as const,

  data: {
    capsuleId,
    revision: 1,
  },
};

const packResult = {
  success: true as const,

  data: {
    id: packId,
    title: "English Foundations",
    revision: 1,
  },
};

const failure = {
  success: false as const,

  code: "CONFLICT",

  message: "Content changed. Refresh and try again.",
};

beforeEach(() => {
  vi.resetAllMocks();
});

describe("Content Pack Server Actions", () => {
  const cases = [
    {
      label: "create pack",
      action: createContentPackAction,
      service: mocks.createContentPack,
    },
    {
      label: "update pack",
      action: updateContentPackAction,
      service: mocks.updateContentPack,
    },
    {
      label: "archive pack",
      action: archiveContentPackAction,
      service: mocks.archiveContentPack,
    },
  ];

  it.each(cases)(
    "$label delegates to the service and revalidates",
    async ({ action, service }) => {
      service.mockResolvedValue(packResult);

      const result = await action({
        contentPackId: packId,
        revision: 0,
      });

      expect(service).toHaveBeenCalledExactlyOnceWith({
        contentPackId: packId,
        revision: 0,
      });

      expect(result).toEqual({
        success: true,
      });

      expect(
        mocks.revalidatePath,
      ).toHaveBeenCalledExactlyOnceWith(
        "/teacher/content",
        "layout",
      );
    },
  );

  it.each(cases)(
    "$label preserves failures without revalidation",
    async ({ action, service }) => {
      service.mockResolvedValue(failure);

      const result = await action({
        contentPackId: packId,
        revision: 0,
      });

      expect(result).toEqual(failure);

      expect(
        mocks.revalidatePath,
      ).not.toHaveBeenCalled();
    },
  );
});

describe("Learning Capsule Server Actions", () => {
  const cases = [
    {
      label: "create draft",
      action: createCapsuleDraftAction,
      service: mocks.createCapsuleDraft,
    },
    {
      label: "save draft",
      action: saveCapsuleDraftAction,
      service: mocks.saveCapsuleDraft,
    },
    {
      label: "open version",
      action: openNewCapsuleVersionAction,
      service: mocks.openNewCapsuleVersion,
    },
    {
      label: "publish version",
      action: publishCapsuleVersionAction,
      service: mocks.publishCapsuleVersion,
    },
  ];

  it.each(cases)(
    "$label returns the persisted identity",
    async ({ action, service }) => {
      service.mockResolvedValue(mutationResult);

      expect(await action(input))
        .toEqual(mutationResult);

      expect(service)
        .toHaveBeenCalledExactlyOnceWith(input);

      expect(
        mocks.revalidatePath,
      ).toHaveBeenCalledExactlyOnceWith(
        "/teacher/content",
        "layout",
      );
    },
  );

  it.each(cases)(
    "$label does not revalidate failed operations",
    async ({ action, service }) => {
      service.mockResolvedValue(failure);

      expect(await action(input))
        .toEqual(failure);

      expect(
        mocks.revalidatePath,
      ).not.toHaveBeenCalled();
    },
  );

  it("archives a capsule and revalidates", async () => {
    mocks.archiveLearningCapsule
      .mockResolvedValue(archiveResult);

    const request = {
      capsuleId,
      revision: 0,
    };

    expect(
      await archiveLearningCapsuleAction(request),
    ).toEqual(archiveResult);

    expect(
      mocks.archiveLearningCapsule,
    ).toHaveBeenCalledExactlyOnceWith(request);

    expect(
      mocks.revalidatePath,
    ).toHaveBeenCalledExactlyOnceWith(
      "/teacher/content",
      "layout",
    );
  });

  it("preserves capsule archive failures", async () => {
    mocks.archiveLearningCapsule
      .mockResolvedValue(failure);

    expect(
      await archiveLearningCapsuleAction({
        capsuleId,
        revision: 0,
      }),
    ).toEqual(failure);

    expect(
      mocks.revalidatePath,
    ).not.toHaveBeenCalled();
  });
});
