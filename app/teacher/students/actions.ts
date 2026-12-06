
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  createStudent,
  updateStudent,
} from "@/lib/students/student-management";

export type StudentFormState = {
  success: boolean;
  message: string;
};

export async function createStudentAction(
  _previousState: StudentFormState,
  formData: FormData,
): Promise<StudentFormState> {
  const result = await createStudent({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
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
    email: formData.get("email"),
    phone: formData.get("phone"),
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
