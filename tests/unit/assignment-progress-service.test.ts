import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const authState =
  vi.hoisted(() => ({
    current: {
      status: "unauthenticated",
    } as
      | { status: "unauthenticated" }
      | { status: "suspended" }
      | {
          status: "authenticated";
          user: {
            id: string;
            role: string;
          };
        },
  }));

const progressState =
  vi.hoisted(() => ({
    startedAt: null as Date | null,
    completions: [] as {
      resourceId: string;
      completedAt: Date;
    }[],
    status: "ACTIVE" as
      | "ACTIVE"
      | "REVOKED",
  }));

vi.mock("@/lib/auth-authorization", () => ({
  getCurrentUserState:
    async () => authState.current,
}));

vi.mock(
  "@/modules/assignments/infrastructure/persistence/prisma-assignment-transaction",
  () => ({
    runStudentAssignmentTransaction:
      async (
        _studentId: string,
        operation: (
          transaction: unknown,
        ) => Promise<unknown>,
      ) =>
        operation({
          $queryRaw: async () => [],
          student: {
            findFirst:
              async () => ({
                id: "student-profile",
                status: "ACTIVE",
                teacherId: "teacher",
                userId: "student",
              }),
          },
          studentCapsuleAssignment: {
            findFirst:
              async () => ({
                id: assignmentId,
                studentId:
                  "student-profile",
                assignedByTeacherId:
                  "teacher",
                capsuleVersionId:
                  "550e8400-e29b-41d4-a716-446655440003",
                status:
                  progressState.status,
                startedAt:
                  progressState.startedAt,
                capsuleVersion: {
                  status:
                    "PUBLISHED",
                  resources: [
                    {
                      id: resourceId,
                      type: "TEXT",
                      source: "NATIVE",
                      text:
                        "Required text",
                      url: null,
                      position: 0,
                    },
                    {
                      id:
                        "550e8400-e29b-41d4-a716-446655440004",
                      type: "TEXT",
                      source: "NATIVE",
                      text:
                        "Second text",
                      url: null,
                      position: 1,
                    },
                  ],
                },
                student: {
                  status:
                    "ACTIVE",
                  teacherId:
                    "teacher",
                  userId:
                    "student",
                },
                completions:
                  progressState.completions,
              }),
            update:
              async (
                args: {
                  data: {
                    startedAt?: Date;
                  };
                },
              ) => {
                if (
                  args.data
                    .startedAt
                ) {
                  progressState.startedAt =
                    args.data
                      .startedAt;
                }
                return {
                  startedAt:
                    progressState.startedAt,
                };
              },
          },
          user: {
            findUnique:
              async () => ({
                role:
                  "TEACHER",
                banned:
                  false,
                banExpires:
                  null,
              }),
          },
          studentResourceCompletion: {
            findUnique:
              async () =>
                progressState
                  .completions
                  .find(
                    (
                      completion,
                    ) =>
                      completion.resourceId ===
                      resourceId,
                  ) ??
                null,
            create:
              async () => {
                const completion =
                  {
                    resourceId,
                    completedAt:
                      new Date(
                        "2026-12-07T13:00:00Z",
                      ),
                  };
                progressState.completions =
                  [
                    ...progressState
                      .completions,
                    completion,
                  ];
                return completion;
              },
          },
        }),
  }),
);

import {
  completeMyResource,
  startMyAssignment,
} from "@/lib/assignments/assignment-progress-service";

const assignmentId =
  "550e8400-e29b-41d4-a716-446655440001";
const resourceId =
  "550e8400-e29b-41d4-a716-446655440002";

describe("assignment progress service authorization", () => {
  beforeEach(() => {
    authState.current = {
      status: "unauthenticated",
    };
    progressState.startedAt =
      null;
    progressState.completions =
      [];
    progressState.status =
      "ACTIVE";
  });

  it("rejects missing student session", async () => {
    expect(
      await startMyAssignment({
        assignmentId,
      }),
    ).toMatchObject({
      success: false,
      code: "FORBIDDEN",
    });
  });

  it("rejects suspended student session", async () => {
    authState.current = {
      status: "suspended",
    };

    expect(
      await completeMyResource({
        assignmentId,
        resourceId,
      }),
    ).toMatchObject({
      success: false,
      code: "FORBIDDEN",
    });
  });

  it("rejects TEACHER and ADMIN progress mutations", async () => {
    for (const role of [
      "TEACHER",
      "ADMIN",
    ]) {
      authState.current = {
        status: "authenticated",
        user: {
          id: "user",
          role,
        },
      };

      expect(
        await startMyAssignment({
          assignmentId,
        }),
      ).toMatchObject({
        success: false,
        code: "FORBIDDEN",
      });
    }
  });

  it("rejects invalid start input", async () => {
    authState.current = {
      status: "authenticated",
      user: {
        id: "student",
        role: "STUDENT",
      },
    };

    expect(
      await startMyAssignment({
        assignmentId: "invalid",
      }),
    ).toMatchObject({
      success: false,
      code: "INVALID_INPUT",
    });
  });

  it("rejects invalid completion input", async () => {
    authState.current = {
      status: "authenticated",
      user: {
        id: "student",
        role: "STUDENT",
      },
    };

    expect(
      await completeMyResource({
        assignmentId,
        resourceId: "invalid",
      }),
    ).toMatchObject({
      success: false,
      code: "INVALID_INPUT",
    });
  });

  it("starts explicitly and preserves repeated start timestamps", async () => {
    authState.current = {
      status: "authenticated",
      user: {
        id: "student",
        role: "STUDENT",
      },
    };

    const first =
      await startMyAssignment({
        assignmentId,
      });
    const repeated =
      await startMyAssignment({
        assignmentId,
      });

    expect(first).toMatchObject({
      success: true,
      data: {
        state: "IN_PROGRESS",
      },
    });
    expect(repeated).toMatchObject({
      success: true,
      data: {
        state: "IN_PROGRESS",
      },
    });
    expect(
      repeated.success &&
        first.success &&
        repeated.data.startedAt?.getTime(),
    ).toBe(
      first.success
        ? first.data.startedAt?.getTime()
        : undefined,
    );
  });

  it("completes a resource and derives partial progress", async () => {
    authState.current = {
      status: "authenticated",
      user: {
        id: "student",
        role: "STUDENT",
      },
    };

    progressState.startedAt =
      new Date(
        "2026-12-07T12:00:00Z",
      );

    const result =
      await completeMyResource({
        assignmentId,
        resourceId,
      });

    expect(result).toMatchObject({
      success: true,
      data: {
        state: "IN_PROGRESS",
        requiredResourceCount: 2,
        completedResourceCount: 1,
        completionPercentage: 50,
        completedResourceIds: [
          resourceId,
        ],
      },
    });
  });

  it("preserves a repeated resource completion timestamp", async () => {
    authState.current = {
      status: "authenticated",
      user: {
        id: "student",
        role: "STUDENT",
      },
    };
    progressState.startedAt =
      new Date(
        "2026-12-07T12:00:00Z",
      );

    await completeMyResource({
      assignmentId,
      resourceId,
    });
    const repeated =
      await completeMyResource({
        assignmentId,
        resourceId,
      });

    expect(
      repeated.success &&
        repeated.data
          .completedResourceIds,
    ).toEqual([resourceId]);
  });
});
