
"use server";

import { revalidatePath } from "next/cache";

import {
  createStudentTeacherNote,
  updateStudentTeacherNote,
} from "@/lib/students/student-notes-service";

export type StudentNoteFormState = {
  success: boolean;
  message: string;
  code?: string;
};

export async function createStudentNoteAction(
  _previousState: StudentNoteFormState,
  formData: FormData,
): Promise<StudentNoteFormState> {
  const studentId = formData.get("studentId");

  if (
    typeof studentId !== "string" ||
    !studentId.trim()
  ) {
    return {
      success: false,
      message: "Invalid student identifier.",
    };
  }

  const result =
    await createStudentTeacherNote(
      studentId,
      {
        content: formData.get("content"),
      },
    );

  if (!result.success) {
    return {
      success: false,
      message: result.message,
    };
  }

  revalidatePath(
    `/teacher/students/${studentId}`,
  );

  return {
    success: true,
    message: result.message,
  };
}

export async function updateStudentNoteAction(
  _previousState: StudentNoteFormState,
  formData: FormData,
): Promise<StudentNoteFormState> {
  const studentId = formData.get("studentId");
  const noteId = formData.get("noteId");

  const revision =
    formData.get("expectedRevision");

  if (
    typeof studentId !== "string" ||
    !studentId.trim() ||
    typeof noteId !== "string" ||
    !noteId.trim() ||
    typeof revision !== "string" ||
    !/^\d+$/.test(revision)
  ) {
    return {
      success: false,
      message: "Invalid note information.",
    };
  }

  const expectedRevision = Number(revision);

  if (
    !Number.isSafeInteger(expectedRevision)
  ) {
    return {
      success: false,
      message: "Invalid note revision.",
    };
  }

  const result =
    await updateStudentTeacherNote(
      studentId,
      noteId,
      {
        content: formData.get("content"),
        expectedRevision,
      },
    );

  if (!result.success) {
    return {
      success: false,
      message: result.message,
      code: result.code,
    };
  }

  revalidatePath(
    `/teacher/students/${studentId}`,
  );

  return {
    success: true,
    message: result.message,
  };
}
