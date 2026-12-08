
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  createStudent,
  updateStudent,
} from "@/lib/students/student-management";

import { provisionStudentAccount } from "@/lib/students/student-provisioning";

export type StudentFormState = {
  success: boolean;
  message: string;
  fieldErrors?: {
    email?: string;
  };
};

import { generateStudentInvitation } from "@/lib/invitations/student-invitation-service";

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

  revalidatePath("/teacher/students");

  redirect(`/teacher/students/${result.student.id}`);
}

export async function updateStudentAction(
  _previousState: StudentFormState,
  formData: FormData,
): Promise<StudentFormState> {
  const studentId = formData.get("studentId");

  if (typeof studentId !== "string" || !studentId) {
    return {
      success: false,
      message: "Invalid student identifier.",
    };
  }

  const result = await updateStudent(studentId, {
    name: formData.get("name"),
    email: formData.get("email") ?? undefined,
    phone: formData.get("phone") ?? "",
    status: formData.get("status"),
  });

  if (!result.success) {
    return result;
  }

  revalidatePath("/teacher/students");
  revalidatePath(`/teacher/students/${studentId}`);

  return {
    success: true,
    message: "Student profile updated successfully.",
  };
}


export async function provisionStudentAccountAction(
  _previousState: StudentFormState,
  formData: FormData,
): Promise<StudentFormState> {
  const studentId = formData.get("studentId");

  if (typeof studentId !== "string" || !studentId) {
    return {
      success: false,
      message: "Invalid student identifier.",
    };
  }

  const result = await provisionStudentAccount(studentId);

  if (result.success) {
    revalidatePath("/teacher/students");
    revalidatePath(`/teacher/students/${studentId}`);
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

  if (typeof studentId !== "string" || !studentId) {
    return {
      success: false,
      message: "Invalid student identifier.",
    };
  }

  const result = await generateStudentInvitation(
    studentId,
  );

  if (result.success) {
    revalidatePath(`/teacher/students/${studentId}`);
  }

  return result;
}
