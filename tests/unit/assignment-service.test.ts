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
      | {
          status: "authenticated";
          user: {
            id: string;
            role: string;
          };
        }
      | { status: "suspended" },
  }));

const assignmentTransactionState =
  vi.hoisted(() => ({
    profile: {
      id: "student-profile",
      name: "Student",
      status: "ACTIVE",
      teacherId: "teacher",
      userId: "student-user",
    },
    assignment: null as null | {
      id: string;
      studentId: string;
      assignedByTeacherId: string;
      capsuleVersionId: string;
      status: "ACTIVE" | "REVOKED";
      instructions: string | null;
      dueDate: Date | null;
      assignedAt: Date;
      revokedAt: Date | null;
      startedAt: Date | null;
      revision: number;
      student: {
        teacherId: string;
        status: "ACTIVE" | "INACTIVE";
        userId: string | null;
      };
      capsuleVersion: {
        id: string;
        capsuleId: string;
        status: "PUBLISHED" | "ARCHIVED";
        versionNumber: number;
        title: string;
        description: string | null;
        resources: {
          id: string;
          title: string;
          description: string | null;
          type: "TEXT" | "DOCUMENT" | "EXTERNAL_VIDEO";
          source: "NATIVE" | "FILE" | "EXTERNAL";
          position: number;
          text: string | null;
          url: string | null;
          assetId: string | null;
          allowDownload: boolean;
        }[];
      };
      completions: {
        resourceId: string;
        completedAt: Date;
      }[];
    },
  }));

vi.mock(
  "@/lib/assignments/assignment-transaction",
  () => ({
    runTeacherAssignmentTransaction:
      async (
        _teacherId: string,
        operation: (
          transaction: unknown,
        ) => Promise<unknown>,
      ) => operation({}),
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
              async () =>
                assignmentTransactionState.profile,
          },
          studentCapsuleAssignment: {
            findFirst:
              async () =>
                assignmentTransactionState.assignment,
          },
          user: {
            findUnique:
              async () => ({
                role: "TEACHER",
                banned: false,
                banExpires: null,
              }),
          },
        }),
  }),
);

vi.mock("@/lib/auth-authorization", () => ({
  getCurrentUserState:
    async () => authState.current,
}));

import {
  createStudentAssignment,
  listAssignableCapsules,
  revokeAssignment,
  updateAssignment,
} from "@/lib/assignments/assignment-service";

import {
  getMyAssignedCapsule,
  getMyAssignment,
  getMyAuthorizedResource,
  listMyAssignments,
} from "@/lib/assignments/student-assignment-query-service";

describe("assignment service authorization", () => {
  beforeEach(() => {
    authState.current = {
      status: "unauthenticated",
    };
  });

  it("rejects missing teacher and student sessions", async () => {
    expect(
      await listAssignableCapsules(),
    ).toMatchObject({
      success: false,
      code: "FORBIDDEN",
    });
    expect(
      await listMyAssignments(),
    ).toMatchObject({
      success: false,
      code: "FORBIDDEN",
    });
  });

  it("rejects suspended teacher and student state", async () => {
    authState.current = {
      status: "suspended",
    };

    expect(
      await listAssignableCapsules(),
    ).toMatchObject({
      success: false,
      code: "FORBIDDEN",
    });
    expect(
      await listMyAssignments(),
    ).toMatchObject({
      success: false,
      code: "FORBIDDEN",
    });
  });

  it("rejects ADMIN in teacher operations", async () => {
    authState.current = {
      status: "authenticated",
      user: {
        id: "admin",
        role: "ADMIN",
      },
    };

    expect(
      await listAssignableCapsules(),
    ).toMatchObject({
      success: false,
      code: "FORBIDDEN",
    });
  });

  it("rejects TEACHER in student operations", async () => {
    authState.current = {
      status: "authenticated",
      user: {
        id: "teacher",
        role: "TEACHER",
      },
    };

    expect(
      await getMyAssignment({
        assignmentId:
          "550e8400-e29b-41d4-a716-446655440001",
      }),
    ).toMatchObject({
      success: false,
      code: "FORBIDDEN",
    });
  });

  it("rejects invalid create and update inputs before mutation", async () => {
    authState.current = {
      status: "authenticated",
      user: {
        id: "teacher",
        role: "TEACHER",
      },
    };

    expect(
      await createStudentAssignment({
        studentId: "invalid",
      }),
    ).toMatchObject({
      success: false,
      code: "INVALID_INPUT",
    });
    expect(
      await updateAssignment({
        assignmentId: "invalid",
        revision: -1,
      }),
    ).toMatchObject({
      success: false,
      code: "INVALID_INPUT",
    });
  });

  it("rejects invalid revoke and lookup inputs", async () => {
    expect(
      await revokeAssignment({
        assignmentId: "invalid",
        revision: 0,
      }),
    ).toMatchObject({
      success: false,
      code: "INVALID_INPUT",
    });
  });

  it("returns metadata-only revoked assignment history", async () => {
    authState.current = {
      status: "authenticated",
      user: {
        id: "student-user",
        role: "STUDENT",
      },
    };
    assignmentTransactionState.profile = {
      id: "student-profile",
      name: "Student",
      status: "ACTIVE",
      teacherId: "teacher",
      userId: "student-user",
    };
    assignmentTransactionState.assignment = {
      id: "550e8400-e29b-41d4-a716-446655440010",
      studentId: "student-profile",
      assignedByTeacherId: "teacher",
      capsuleVersionId:
        "550e8400-e29b-41d4-a716-446655440011",
      status: "REVOKED",
      instructions: "Secret active instructions",
      dueDate: null,
      assignedAt: new Date(),
      revokedAt: new Date(),
      startedAt: new Date(),
      revision: 1,
      student: {
        teacherId: "teacher",
        status: "ACTIVE",
        userId: "student-user",
      },
      capsuleVersion: {
        id:
          "550e8400-e29b-41d4-a716-446655440011",
        capsuleId:
          "550e8400-e29b-41d4-a716-446655440012",
        status: "PUBLISHED",
        versionNumber: 1,
        title: "Private title",
        description: "Private description",
        resources: [
          {
            id:
              "550e8400-e29b-41d4-a716-446655440013",
            title: "Private text",
            description: null,
            type: "TEXT",
            source: "NATIVE",
            position: 0,
            text: "Private payload",
            url: null,
            assetId: null,
            allowDownload: false,
          },
        ],
      },
      completions: [],
    };

    const result =
      await getMyAssignment({
        assignmentId:
          "550e8400-e29b-41d4-a716-446655440010",
      });

    expect(result).toMatchObject({
      success: true,
      data: {
        status: "REVOKED",
        instructions: null,
      },
    });

    const capsule =
      await getMyAssignedCapsule({
        assignmentId:
          "550e8400-e29b-41d4-a716-446655440010",
      });

    expect(capsule).toMatchObject({
      success: false,
      code: "INVALID_STATUS",
    });
  });

  it("denies cross-version and managed FILE resource access", async () => {
    authState.current = {
      status: "authenticated",
      user: {
        id: "student-user",
        role: "STUDENT",
      },
    };

    assignmentTransactionState.assignment = {
      id: "550e8400-e29b-41d4-a716-446655440020",
      studentId: "student-profile",
      assignedByTeacherId: "teacher",
      capsuleVersionId:
        "550e8400-e29b-41d4-a716-446655440021",
      status: "ACTIVE",
      instructions: null,
      dueDate: null,
      assignedAt: new Date(),
      revokedAt: null,
      startedAt: new Date(),
      revision: 0,
      student: {
        teacherId: "teacher",
        status: "ACTIVE",
        userId: "student-user",
      },
      capsuleVersion: {
        id:
          "550e8400-e29b-41d4-a716-446655440021",
        capsuleId:
          "550e8400-e29b-41d4-a716-446655440022",
        status: "PUBLISHED",
        versionNumber: 1,
        title: "Pinned title",
        description: null,
        resources: [
          {
            id:
              "550e8400-e29b-41d4-a716-446655440023",
            title: "Managed document",
            description: null,
            type: "DOCUMENT",
            source: "FILE",
            position: 0,
            text: null,
            url: null,
            assetId:
              "550e8400-e29b-41d4-a716-446655440024",
            allowDownload: false,
          },
        ],
      },
      completions: [],
    };

    const crossVersion =
      await getMyAuthorizedResource({
        assignmentId:
          "550e8400-e29b-41d4-a716-446655440020",
        resourceId:
          "550e8400-e29b-41d4-a716-446655440099",
      });

    expect(crossVersion).toMatchObject({
      success: false,
      code: "NOT_FOUND",
    });

    const managedFile =
      await getMyAuthorizedResource({
        assignmentId:
          "550e8400-e29b-41d4-a716-446655440020",
        resourceId:
          "550e8400-e29b-41d4-a716-446655440023",
      });

    expect(managedFile).toMatchObject({
      success: false,
      code: "RESOURCE_UNAVAILABLE",
    });
  });
});
