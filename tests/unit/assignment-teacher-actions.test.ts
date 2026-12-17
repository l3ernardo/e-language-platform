
import { beforeEach, describe, expect, it, vi } from "vitest";

const assignmentCalls =
  vi.hoisted(() => ({
    create: vi.fn(),
    update: vi.fn(),
    revoke: vi.fn(),
  }));

vi.mock(
  "@/lib/assignments/revoke-assignment",
  () => ({
    revokeAssignment: assignmentCalls.revoke,
  }),
);

vi.mock(
  "@/lib/assignments/update-assignment-metadata",
  () => ({
    updateAssignmentMetadata: assignmentCalls.update,
  }),
);

vi.mock(
  "@/lib/assignments/create-student-assignment",
  () => ({
    createStudentAssignment: assignmentCalls.create,
  }),
);

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import {
  createAssignmentAction,
  revokeAssignmentAction,
  updateAssignmentAction,
} from "@/app/teacher/students/assignment-actions";
import { assignmentActionInitialState } from "@/app/teacher/students/assignment-action-state";
import * as serverActions from "@/app/teacher/students/assignment-actions";

describe("teacher assignment actions", () => {
  it("exports only asynchronous server actions at runtime", () => {
    expect(Object.keys(serverActions).sort()).toEqual(["createAssignmentAction", "revokeAssignmentAction", "updateAssignmentAction"]);
    for (const action of Object.values(serverActions)) expect(typeof action).toBe("function");
  });

  beforeEach(() => {
    assignmentCalls.create.mockReset();
    assignmentCalls.update.mockReset();
    assignmentCalls.revoke.mockReset();
  });

  it("creates an assignment with exact version confirmation", async () => {
    assignmentCalls.create.mockResolvedValue({
      success: true,
      data: {
        assignmentId:
          "550e8400-e29b-41d4-a716-446655440010",
      },
    });

    const form = new FormData();
    form.set(
      "studentId",
      "550e8400-e29b-41d4-a716-446655440001",
    );
    form.set(
      "capsuleId",
      "550e8400-e29b-41d4-a716-446655440002",
    );
    form.set(
      "confirmedVersionId",
      "550e8400-e29b-41d4-a716-446655440003",
    );
    form.set("expectedCapsuleRevision", "4");
    form.set("instructions", "Read first.");
    form.set("dueDate", "2026-12-31");

    const result = await createAssignmentAction(
      assignmentActionInitialState,
      form,
    );

    expect(result.success).toBe(true);
    expect(assignmentCalls.create).toHaveBeenCalledWith({
      studentId:
        "550e8400-e29b-41d4-a716-446655440001",
      capsuleId:
        "550e8400-e29b-41d4-a716-446655440002",
      confirmedVersionId:
        "550e8400-e29b-41d4-a716-446655440003",
      expectedCapsuleRevision: 4,
      instructions: "Read first.",
      dueDate: "2026-12-31",
    });
  });

  it("maps stale version conflicts to UI feedback", async () => {
    assignmentCalls.create.mockResolvedValue({
      success: false,
      code: "STALE_VERSION",
      message:
        "The capsule changed. Refresh and reconfirm.",
    });

    const form = new FormData();
    form.set(
      "studentId",
      "550e8400-e29b-41d4-a716-446655440001",
    );
    form.set(
      "capsuleId",
      "550e8400-e29b-41d4-a716-446655440002",
    );
    form.set(
      "confirmedVersionId",
      "550e8400-e29b-41d4-a716-446655440003",
    );
    form.set("expectedCapsuleRevision", "4");

    expect(
      await createAssignmentAction(
        assignmentActionInitialState,
        form,
      ),
    ).toMatchObject({
      success: false,
      code: "STALE_VERSION",
    });
  });

  it("supports explicit metadata clearing", async () => {
    assignmentCalls.update.mockResolvedValue({
      success: true,
      data: {
        assignmentId:
          "550e8400-e29b-41d4-a716-446655440010",
        revision: 1,
      },
    });

    const form = new FormData();
    form.set(
      "assignmentId",
      "550e8400-e29b-41d4-a716-446655440010",
    );
    form.set(
      "studentId",
      "550e8400-e29b-41d4-a716-446655440001",
    );
    form.set("revision", "0");
    form.set("instructions", "");
    form.set("dueDate", "");

    expect(
      await updateAssignmentAction(
        assignmentActionInitialState,
        form,
      ),
    ).toMatchObject({
      success: true,
    });

    expect(assignmentCalls.update).toHaveBeenCalledWith({
      assignmentId:
        "550e8400-e29b-41d4-a716-446655440010",
      revision: 0,
      instructions: null,
      dueDate: null,
    });
  });

  it("preserves metadata fields omitted from an update request", async () => {
    assignmentCalls.update.mockResolvedValue({
      success: true,
      data: {
        assignmentId:
          "550e8400-e29b-41d4-a716-446655440010",
        revision: 1,
      },
    });

    const form = new FormData();
    form.set(
      "assignmentId",
      "550e8400-e29b-41d4-a716-446655440010",
    );
    form.set(
      "studentId",
      "550e8400-e29b-41d4-a716-446655440001",
    );
    form.set("revision", "0");

    await updateAssignmentAction(
      assignmentActionInitialState,
      form,
    );

    expect(assignmentCalls.update).toHaveBeenCalledWith({
      assignmentId:
        "550e8400-e29b-41d4-a716-446655440010",
      revision: 0,
      instructions: undefined,
      dueDate: undefined,
    });
  });

  it("rejects malformed revisions instead of coercing them to zero", async () => {
    const form = new FormData();
    form.set(
      "assignmentId",
      "550e8400-e29b-41d4-a716-446655440010",
    );
    form.set(
      "studentId",
      "550e8400-e29b-41d4-a716-446655440001",
    );
    form.set("revision", "");

    expect(
      await updateAssignmentAction(
        assignmentActionInitialState,
        form,
      ),
    ).toMatchObject({
      success: false,
      code: "INVALID_INPUT",
    });

    expect(assignmentCalls.update).not.toHaveBeenCalled();
  });

  it("dispatches a revoke request with the current assignment revision", async () => {
    assignmentCalls.revoke.mockResolvedValue({
      success: true,
      data: {
        assignmentId:
          "550e8400-e29b-41d4-a716-446655440010",
        revokedAt: new Date(),
      },
    });

    const form = new FormData();
    form.set(
      "assignmentId",
      "550e8400-e29b-41d4-a716-446655440010",
    );
    form.set(
      "studentId",
      "550e8400-e29b-41d4-a716-446655440001",
    );
    form.set("revision", "0");

    expect(
      await revokeAssignmentAction(
        assignmentActionInitialState,
        form,
      ),
    ).toMatchObject({
      success: true,
    });
  });

  it("maps duplicate assignment errors", async () => {
    assignmentCalls.create.mockResolvedValue({
      success: false,
      code: "DUPLICATE_ASSIGNMENT",
      message:
        "This student already has an active assignment.",
    });

    const form = new FormData();
    form.set(
      "studentId",
      "550e8400-e29b-41d4-a716-446655440001",
    );
    form.set(
      "capsuleId",
      "550e8400-e29b-41d4-a716-446655440002",
    );
    form.set(
      "confirmedVersionId",
      "550e8400-e29b-41d4-a716-446655440003",
    );
    form.set("expectedCapsuleRevision", "4");

    expect(
      await createAssignmentAction(
        assignmentActionInitialState,
        form,
      ),
    ).toMatchObject({
      success: false,
      code: "DUPLICATE_ASSIGNMENT",
    });
  });
});
