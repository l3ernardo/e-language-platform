import { describe, expect, it, vi } from "vitest";
import type {
  AssignableCapsuleSnapshot,
  ListAssignableCapsulesRepository,
} from "@/modules/assignments/application/ports/list-assignable-capsules-repository";
import { ListAssignableCapsules } from "@/modules/assignments/application/use-cases/list-assignable-capsules";

function createCapsule(
  overrides: Partial<AssignableCapsuleSnapshot> = {},
): AssignableCapsuleSnapshot {
  return {
    id: "capsule-1",
    status: "PUBLISHED",
    revision: 4,
    versions: [
      {
        id: "version-2",
        versionNumber: 2,
        status: "PUBLISHED",
        title: "Latest published",
        metadata: { learningCycleStages: ["EXPLORE"] },
        resources: [
          {
            id: "resource-1",
            capsuleVersionId: "version-2",
            type: "TEXT",
            source: "NATIVE",
            text: "Learning content",
            url: null,
          },
        ],
      },
      {
        id: "version-3",
        versionNumber: 3,
        status: "DRAFT",
        title: "Newer draft",
        metadata: {},
        resources: [],
      },
    ],
    ...overrides,
  };
}

function createUseCase(capsules: AssignableCapsuleSnapshot[]) {
  const repository: ListAssignableCapsulesRepository = {
    findTeacherCapsules: vi.fn().mockResolvedValue(capsules),
  };
  return {
    useCase: new ListAssignableCapsules(repository),
    repository,
  };
}

describe("ListAssignableCapsules", () => {
  it("lists teacher-owned capsules and selects the latest published version, not a newer draft", async () => {
    const { useCase, repository } = createUseCase([createCapsule()]);

    await expect(useCase.execute("teacher-1")).resolves.toEqual([
      {
        capsuleId: "capsule-1",
        title: "Latest published",
        capsuleVersionId: "version-2",
        versionNumber: 2,
        capsuleRevision: 4,
        metadata: { learningCycleStages: ["EXPLORE"] },
        resourceCount: 1,
        eligible: true,
        rejectionReason: "NONE",
      },
    ]);

    expect(repository.findTeacherCapsules).toHaveBeenCalledWith("teacher-1");
  });

  it("marks archived capsules as ineligible", async () => {
    const { useCase } = createUseCase([
      createCapsule({ status: "ARCHIVED" }),
    ]);

    await expect(useCase.execute("teacher-1")).resolves.toMatchObject([
      { eligible: false, rejectionReason: "ARCHIVED" },
    ]);
  });

  it("marks capsules without a published version as ineligible", async () => {
    const { useCase } = createUseCase([
      createCapsule({
        versions: [
          {
            id: "draft-1",
            versionNumber: 1,
            status: "DRAFT",
            title: "Draft only",
            metadata: {},
            resources: [],
          },
        ],
      }),
    ]);

    await expect(useCase.execute("teacher-1")).resolves.toMatchObject([
      {
        title: "Draft only",
        capsuleVersionId: null,
        eligible: false,
        rejectionReason: "NOT_PUBLISHED",
      },
    ]);
  });

  it("marks empty published versions as ineligible", async () => {
    const { useCase } = createUseCase([
      createCapsule({
        versions: [
          {
            id: "version-1",
            versionNumber: 1,
            status: "PUBLISHED",
            title: "Empty",
            metadata: {},
            resources: [],
          },
        ],
      }),
    ]);

    await expect(useCase.execute("teacher-1")).resolves.toMatchObject([
      { eligible: false, rejectionReason: "EMPTY", resourceCount: 0 },
    ]);
  });

  it("marks unsupported resources as ineligible", async () => {
    const { useCase } = createUseCase([
      createCapsule({
        versions: [
          {
            id: "version-1",
            versionNumber: 1,
            status: "PUBLISHED",
            title: "Unsupported",
            metadata: {},
            resources: [
              {
                id: "resource-1",
                capsuleVersionId: "version-1",
                type: "DOCUMENT",
                source: "FILE",
                text: null,
                url: null,
              },
            ],
          },
        ],
      }),
    ]);

    await expect(useCase.execute("teacher-1")).resolves.toMatchObject([
      {
        eligible: false,
        rejectionReason: "UNSUPPORTED_RESOURCE",
        resourceCount: 1,
      },
    ]);
  });
});
