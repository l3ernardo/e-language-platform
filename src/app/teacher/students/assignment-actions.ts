"use server";

import { revalidatePath } from "next/cache";

import { revokeAssignment } from "@/lib/assignments/revoke-assignment";
import { updateAssignmentMetadata } from "@/lib/assignments/update-assignment-metadata";
import { createStudentAssignment } from "@/lib/assignments/create-student-assignment";

import {
  assignmentLookupSchema,
  studentAssignmentListingSchema,
} from "@/lib/validations/assignment.schema";

export type TeacherAssignmentActionState = {
  success: boolean;
  code?: string;
  message: string;
};

const initialMessage = "";

function revalidateStudentAssignments(
  studentId: string,
  assignmentId?: string,
) {
  const studentPath =
    `/teacher/students/${encodeURIComponent(studentId)}`;

  revalidatePath(
    studentPath,
  );
  revalidatePath(
    `${studentPath}/assignments`,
  );
  revalidatePath(
    `${studentPath}/assignments/new`,
  );

  if (assignmentId) {
    revalidatePath(
      `${studentPath}/assignments/${encodeURIComponent(assignmentId)}`,
    );
  }
}

function parseStudentId(
  value: FormDataEntryValue | null,
): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const parsed =
    studentAssignmentListingSchema.safeParse({
      studentId: value,
    });

  return parsed.success
    ? parsed.data.studentId
    : null;
}

function parseAssignmentId(
  value: FormDataEntryValue | null,
): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const parsed =
    assignmentLookupSchema.safeParse({
      assignmentId: value,
    });

  return parsed.success
    ? parsed.data.assignmentId
    : null;
}

function parseRevision(
  value: FormDataEntryValue | null,
): number | null {
  if (
    typeof value !== "string" ||
    !/^(0|[1-9]\d*)$/.test(value)
  ) {
    return null;
  }

  const revision = Number(value);
  return Number.isSafeInteger(revision)
    ? revision
    : null;
}

export async function createAssignmentAction(
  _previousState:
    TeacherAssignmentActionState,
  formData: FormData,
): Promise<TeacherAssignmentActionState> {
  const studentId =
    parseStudentId(
      formData.get("studentId"),
    );
  const capsuleId =
    formData.get("capsuleId");
  const confirmedVersionId =
    formData.get(
      "confirmedVersionId",
    );
  const revision =
    parseRevision(
      formData.get(
        "expectedCapsuleRevision",
      ),
    );
  const instructionsValue =
    formData.get("instructions");
  const dueDateValue =
    formData.get("dueDate");

  if (
    studentId === null ||
    typeof capsuleId !== "string" ||
    typeof confirmedVersionId !==
      "string" ||
    revision === null
  ) {
    return {
      success: false,
      code: "INVALID_INPUT",
      message:
        "The assignment details are incomplete.",
    };
  }

  if (
    (instructionsValue !== null &&
      typeof instructionsValue !==
        "string") ||
    (dueDateValue !== null &&
      typeof dueDateValue !== "string")
  ) {
    return {
      success: false,
      code: "INVALID_INPUT",
      message:
        "The assignment details are invalid.",
    };
  }

  const instructions =
    instructionsValue === null
      ? undefined
      : instructionsValue.trim()
          .length > 0
        ? instructionsValue
        : null;

  const dueDate =
    dueDateValue === null
      ? undefined
      : dueDateValue.trim().length > 0
        ? dueDateValue
        : null;

  const result =
    await createStudentAssignment({
      studentId,
      capsuleId,
      confirmedVersionId,
      expectedCapsuleRevision: revision,
      instructions,
      dueDate,
    });

  if (!result.success) {
    return {
      success: false,
      code: result.code,
      message: result.message,
    };
  }

  revalidateStudentAssignments(
    studentId,
  );

  return {
    success: true,
    message:
      "Learning Capsule assigned successfully.",
  };
}

export async function updateAssignmentAction(
  _previousState:
    TeacherAssignmentActionState,
  formData: FormData,
): Promise<TeacherAssignmentActionState> {
  const assignmentId =
    parseAssignmentId(
      formData.get("assignmentId"),
    );
  const studentId =
    parseStudentId(
      formData.get("studentId"),
    );
  const revision =
    parseRevision(
      formData.get("revision"),
    );

  if (
    assignmentId === null ||
    studentId === null ||
    revision === null
  ) {
    return {
      success: false,
      code: "INVALID_INPUT",
      message:
        "The assignment details are incomplete.",
    };
  }

  const instructionsValue =
    formData.get("instructions");
  const dueDateValue =
    formData.get("dueDate");

  if (
    (instructionsValue !== null &&
      typeof instructionsValue !==
        "string") ||
    (dueDateValue !== null &&
      typeof dueDateValue !== "string")
  ) {
    return {
      success: false,
      code: "INVALID_INPUT",
      message:
        "The assignment details are invalid.",
    };
  }

  const result =
    await updateAssignmentMetadata({
      assignmentId,
      revision,
      instructions:
        instructionsValue === null
          ? undefined
          : instructionsValue.trim()
              .length > 0
            ? instructionsValue
            : null,
      dueDate:
        dueDateValue === null
          ? undefined
          : dueDateValue.trim()
              .length > 0
            ? dueDateValue
            : null,
    });

  if (!result.success) {
    return {
      success: false,
      code: result.code,
      message: result.message,
    };
  }

  revalidateStudentAssignments(
    studentId,
    assignmentId,
  );

  return {
    success: true,
    message:
      "Assignment details updated successfully.",
  };
}

export async function revokeAssignmentAction(
  _previousState:
    TeacherAssignmentActionState,
  formData: FormData,
): Promise<TeacherAssignmentActionState> {
  const assignmentId =
    parseAssignmentId(
      formData.get("assignmentId"),
    );
  const studentId =
    parseStudentId(
      formData.get("studentId"),
    );
  const revision =
    parseRevision(
      formData.get("revision"),
    );

  if (
    assignmentId === null ||
    studentId === null ||
    revision === null
  ) {
    return {
      success: false,
      code: "INVALID_INPUT",
      message:
        "The revoke request is incomplete.",
    };
  }

  const result =
    await revokeAssignment({
      assignmentId,
      revision,
    });

  if (!result.success) {
    return {
      success: false,
      code: result.code,
      message: result.message,
    };
  }

  revalidateStudentAssignments(
    studentId,
    assignmentId,
  );

  return {
    success: true,
    message:
      "Assignment revoked. Existing progress is preserved.",
  };
}

export const assignmentActionInitialState:
  TeacherAssignmentActionState = {
  success: false,
  message: initialMessage,
};
