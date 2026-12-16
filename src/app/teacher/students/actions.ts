
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  createStudent,
  updateStudent,
  updateStudentLearningText,
} from "@/lib/students/student-management";

import {
  provisionStudentAccount,
} from "@/lib/students/student-provisioning";

import {
  changeStudentAcademicStatus,
} from "@/lib/students/student-status-service";

import {
  generateStudentInvitation,
} from "@/lib/invitations/student-invitation-service";

export type StudentFormState = {
  success: boolean;
  message: string;
  fieldErrors?: Record<string, string | undefined>;
};

export async function createStudentAction(
  _previousState: StudentFormState,
  formData: FormData,
): Promise<StudentFormState> {
  const result = await createStudent({
    name: formData.get("name"),

    email: formData.get("email") ?? "",

    phone: formData.get("phone") ?? "",
  });

  if (!result.success) {
    return result;
  }

  revalidatePath("/teacher");
  revalidatePath("/teacher/students");

  redirect(`/teacher/students/${result.student.id}`);
}

export async function updateStudentAction(
  _previousState: StudentFormState,
  formData: FormData,
): Promise<StudentFormState> {
  const studentId = formData.get("studentId");

  if (
    typeof studentId !== "string" ||
    !studentId
  ) {
    return {
      success: false,
      message: "Invalid student identifier.",
    };
  }

  const result = await updateStudent(
    studentId,
    {
      name: formData.get("name"),

      email:
        formData.get("email") ?? undefined,

      phone:
        formData.get("phone") ?? "",

      preferredName:
        formData.get("preferredName") ??
        undefined,

      dateOfBirth:
        formData.get("dateOfBirth") ??
        undefined,

      timeZone:
        formData.get("timeZone") ??
        undefined,

      learningLanguage:
        formData.get("learningLanguage") ??
        undefined,

      proficiencyLevel:
        formData.get("proficiencyLevel") ??
        undefined,

      learningGoals:
        formData.get("learningGoals") ??
        undefined,

      guardianName:
        formData.get("guardianName") ??
        undefined,

      guardianEmail:
        formData.get("guardianEmail") ??
        undefined,

      guardianPhone:
        formData.get("guardianPhone") ??
        undefined,
    },
  );

  if (!result.success) {
    return result;
  }

  revalidatePath("/teacher");
  revalidatePath("/teacher/students");

  revalidatePath(
    `/teacher/students/${studentId}`,
  );

  return {
    success: true,
    message:
      "Student profile updated successfully.",
  };
}

export async function provisionStudentAccountAction(
  _previousState: StudentFormState,
  formData: FormData,
): Promise<StudentFormState> {
  const studentId = formData.get("studentId");

  if (
    typeof studentId !== "string" ||
    !studentId
  ) {
    return {
      success: false,
      message: "Invalid student identifier.",
    };
  }

  const result =
    await provisionStudentAccount(studentId);

  if (result.success) {
    revalidatePath("/teacher/students");

    revalidatePath(
      `/teacher/students/${studentId}`,
    );

    revalidatePath("/admin/users");
  }

  return result;
}

export type StudentInvitationState = {
  success: boolean;
  message: string;
  url?: string;
  expiresAt?: string;
};

export async function generateStudentInvitationAction(
  _previousState: StudentInvitationState,
  formData: FormData,
): Promise<StudentInvitationState> {
  const studentId = formData.get("studentId");

  if (
    typeof studentId !== "string" ||
    !studentId
  ) {
    return {
      success: false,
      message: "Invalid student identifier.",
    };
  }

  const result =
    await generateStudentInvitation(
      studentId,
    );

  if (result.success) {
    revalidatePath(
      `/teacher/students/${studentId}`,
    );
  }

  return result;
}

export type StudentStatusFormState = {
  success: boolean;
  message: string;
  code?: string;
};

export async function changeStudentStatusAction(
  _previousState: StudentStatusFormState,
  formData: FormData,
): Promise<StudentStatusFormState> {
  const studentId = formData.get("studentId");

  if (
    typeof studentId !== "string" ||
    !studentId.trim()
  ) {
    return {
      success: false,

      message:
        "Invalid student identifier.",

      code: "INVALID_INPUT",
    };
  }

  const result =
    await changeStudentAcademicStatus(
      studentId,
      {
        status: formData.get("status"),

        reason: formData.get("reason") || undefined,

        observation:
          formData.get("observation") ??
          undefined,

        expectedReturnDate:
          formData.get("expectedReturnDate") ||
          null,

        expectedStatus:
          formData.get("expectedStatus"),

        expectedUpdatedAt:
          formData.get("expectedUpdatedAt"),

        activationConfirmed:
          formData.get("activationConfirmed") ===
          "on",
      },
    );

  if (!result.success) {
    return {
      success: false,
      message: result.message,
      code: result.code,
    };
  }

  revalidatePath("/teacher");
  revalidatePath("/teacher/students");

  revalidatePath(
    `/teacher/students/${studentId}`,
  );

  return {
    success: true,
    message: result.message,
  };
}


export async function updateStudentLearningAction(_previous: StudentFormState, formData: FormData): Promise<StudentFormState> {
  const studentId = formData.get("studentId");
  const field = formData.get("field");
  const value = formData.get("value");
  if (typeof studentId !== "string" || (field !== "learningGoals" && field !== "currentFocus") || typeof value !== "string") {
    return { success: false, message: "Invalid learning information." };
  }
  const result = await updateStudentLearningText(studentId, field, value);
  if (result.success) revalidatePath(`/teacher/students/${studentId}`);
  return result;
}
