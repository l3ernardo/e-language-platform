
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { requireTeacher } from "./require-teacher";

const noteContentSchema = z
  .string()
  .trim()
  .min(1, "Please enter a note.")
  .max(5000, "Notes cannot exceed 5000 characters.");

const createNoteSchema = z.object({
  content: noteContentSchema,
});

const updateNoteSchema = z.object({
  content: noteContentSchema,

  expectedRevision: z
    .number()
    .int()
    .nonnegative(),
});

const noteSelect = {
  id: true,
  studentId: true,
  authorId: true,
  content: true,
  revision: true,
  createdAt: true,
  updatedAt: true,

  author: {
    select: {
      id: true,
      name: true,
    },
  },
} as const;

export async function getStudentTeacherNotes(
  studentId: string,
) {
  const teacher = await requireTeacher();

  const notes =
    await prisma.studentTeacherNote.findMany({
      where: {
        studentId,

        student: {
          teacherId: teacher.id,
        },
      },

      select: noteSelect,

      orderBy: [
        { createdAt: "desc" },
        { id: "desc" },
      ],
    });

  return notes.map((note) => ({
    ...note,
    canEdit: note.authorId === teacher.id,
  }));
}

export async function createStudentTeacherNote(
  studentId: string,
  input: unknown,
) {
  const teacher = await requireTeacher();

  const parsed =
    createNoteSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false as const,

      message:
        parsed.error.issues[0]?.message ??
        "Invalid note.",
    };
  }

  if (
    typeof studentId !== "string" ||
    !studentId.trim()
  ) {
    return {
      success: false as const,
      message: "Invalid student identifier.",
    };
  }

  try {
    return await prisma.$transaction(
      async (transaction) => {
        const student =
          await transaction.student.findFirst({
            where: {
              id: studentId,
              teacherId: teacher.id,
            },

            select: {
              id: true,
            },
          });

        if (!student) {
          return {
            success: false as const,
            message: "Student not found.",
          };
        }

        const note =
          await transaction.studentTeacherNote.create({
            data: {
              studentId: student.id,
              authorId: teacher.id,
              content: parsed.data.content,
            },

            select: noteSelect,
          });

        return {
          success: true as const,
          message: "Private note added.",
          note,
        };
      },

      {
        isolationLevel: "Serializable",
      },
    );
  } catch {
    console.error(
      "[Student Notes] Unable to create note.",
    );

    return {
      success: false as const,
      message: "Unable to add private note.",
    };
  }
}

export async function updateStudentTeacherNote(
  studentId: string,
  noteId: string,
  input: unknown,
) {
  const teacher = await requireTeacher();

  const parsed =
    updateNoteSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false as const,

      message:
        parsed.error.issues[0]?.message ??
        "Invalid note.",
    };
  }

  if (
    typeof studentId !== "string" ||
    !studentId.trim() ||
    typeof noteId !== "string" ||
    !noteId.trim()
  ) {
    return {
      success: false as const,
      message: "Invalid note identifier.",
    };
  }

  try {
    const updated =
      await prisma.studentTeacherNote.updateMany({
        where: {
          id: noteId,
          studentId,
          authorId: teacher.id,

          revision:
            parsed.data.expectedRevision,

          student: {
            teacherId: teacher.id,
          },
        },

        data: {
          content: parsed.data.content,

          revision: {
            increment: 1,
          },
        },
      });

    if (updated.count !== 1) {
      return {
        success: false as const,
        code: "CONFLICT" as const,

        message:
          "This note has changed or is no longer available. Refresh the profile and try again.",
      };
    }

    return {
      success: true as const,
      message: "Private note updated.",
    };
  } catch {
    console.error(
      "[Student Notes] Unable to update note.",
    );

    return {
      success: false as const,
      message: "Unable to update private note.",
    };
  }
}

export type StudentTeacherNoteEntry =
  Awaited<
    ReturnType<typeof getStudentTeacherNotes>
  >[number];
