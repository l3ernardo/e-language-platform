
import { prisma } from "@/lib/prisma";

import {
  createStudentSchema,
  updateStudentSchema,
} from "@/lib/validations/student.schema";

import { requireTeacher } from "./require-teacher";

import {
  INITIAL_STUDENT_STATUS,
} from "./student-status-domain";

const studentSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,

  preferredName: true,
  dateOfBirth: true,
  timeZone: true,

  learningLanguage: true,
  proficiencyLevel: true,
  learningGoals: true,
  currentFocus: true,

  guardianName: true,
  guardianEmail: true,
  guardianPhone: true,

  status: true,
  statusReason: true,
  statusChangedAt: true,
  expectedReturnDate: true,

  userId: true,
  createdAt: true,
  updatedAt: true,

  user: {
    select: {
      role: true,
      banned: true,
      banExpires: true,
      invitation: { select: { expiresAt: true, consumedAt: true } },

      accounts: {
        where: {
          providerId: "credential",
        },

        select: {
          id: true,
        },
      },
    },
  },
} as const;

export async function getStudents() {
  const teacher = await requireTeacher();

  return prisma.student.findMany({
    where: {
      teacherId: teacher.id,
    },

    select: studentSelect,

    orderBy: [
      { name: "asc" },
      { id: "asc" },
    ],
  });
}

export async function getStudent(
  studentId: string,
) {
  const teacher = await requireTeacher();

  return prisma.student.findFirst({
    where: {
      id: studentId,
      teacherId: teacher.id,
    },

    select: studentSelect,
  });
}

export async function createStudent(
  input: unknown,
) {
  const teacher = await requireTeacher();

  const parsed =
    createStudentSchema.safeParse(input);

  if (!parsed.success) {
    const emailError =
      parsed.error.issues.find(
        (issue) => issue.path[0] === "email",
      );

    return {
      success: false as const,

      message:
        emailError?.message ??
        "Please provide valid student information.",

      fieldErrors: emailError
        ? { email: emailError.message }
        : undefined,
    };
  }

  const { name, email, phone } = parsed.data;

  try {
    const student = await prisma.$transaction(
      async (transaction) => {
        const changedAt = new Date();

        const registeredStudent =
          await transaction.student.create({
            data: {
              name,
              email,
              phone: phone || null,

              teacherId: teacher.id,

              status:
                INITIAL_STUDENT_STATUS.status,

              statusReason:
                INITIAL_STUDENT_STATUS.reason,

              statusChangedAt: changedAt,
            },

            select: studentSelect,
          });

        await transaction.studentStatusHistory.create({
          data: {
            studentId: registeredStudent.id,

            changedById: teacher.id,

            previousStatus: null,

            newStatus:
              INITIAL_STUDENT_STATUS.status,

            reason:
              INITIAL_STUDENT_STATUS.reason,

            observation: null,

            expectedReturnDate: null,

            changedAt,
          },
        });

        return registeredStudent;
      },
    );

    return {
      success: true as const,
      student,
    };
  } catch {
    console.error(
      "[Student Management] Registration failed.",
    );

    return {
      success: false as const,
      message: "Unable to register student.",
    };
  }
}

export async function updateStudent(
  studentId: string,
  input: unknown,
) {
  const teacher = await requireTeacher();

  const parsed =
    updateStudentSchema.safeParse(input);

  if (!parsed.success) {
    const fieldErrors: Record<string, string> =
      {};

    for (const issue of parsed.error.issues) {
      const field = issue.path[0];

      if (
        typeof field === "string" &&
        !fieldErrors[field]
      ) {
        fieldErrors[field] = issue.message;
      }
    }

    return {
      success: false as const,

      message:
        fieldErrors.email ??
        parsed.error.issues[0]?.message ??
        "Invalid student information.",

      fieldErrors,
    };
  }

  const {
    name,
    email,
    phone,

    preferredName,
    dateOfBirth,
    timeZone,

    learningLanguage,
    proficiencyLevel,
    learningGoals,

    guardianName,
    guardianEmail,
    guardianPhone,
  } = parsed.data;

  try {
    const existing =
      await prisma.student.findFirst({
        where: {
          id: studentId,
          teacherId: teacher.id,
        },

        select: {
          id: true,
          email: true,
          dateOfBirth: true,
          guardianName: true,
          guardianEmail: true,
          guardianPhone: true,
        },
      });

    if (!existing) {
      return {
        success: false as const,
        message: "Student not found.",
      };
    }

    if (
      email !== undefined &&
      !email &&
      existing.email
    ) {
      const message =
        "An existing email address cannot be removed.";

      return {
        success: false as const,
        message,
        fieldErrors: { email: message },
      };
    }

    const effectiveBirth = dateOfBirth === undefined
      ? existing.dateOfBirth?.toISOString().slice(0, 10)
      : dateOfBirth;
    if (effectiveBirth) {
      const today = new Date().toISOString().slice(0, 10);
      const age = Number(today.slice(0, 4)) - Number(effectiveBirth.slice(0, 4)) - (today.slice(5) < effectiveBirth.slice(5) ? 1 : 0);
      if (age < 18) {
        const fieldErrors: Record<string, string> = {};
        if (!(guardianName ?? existing.guardianName)?.trim()) fieldErrors.guardianName = "Guardian name is required for students under 18.";
        if (!(guardianEmail ?? existing.guardianEmail)?.trim()) fieldErrors.guardianEmail = "Guardian email is required for students under 18.";
        if (!(guardianPhone ?? existing.guardianPhone)?.trim()) fieldErrors.guardianPhone = "Guardian phone is required for students under 18.";
        if (Object.keys(fieldErrors).length) return { success: false as const, message: "Complete the parent / guardian information.", fieldErrors };
      }
    }

    const updated =
      await prisma.student.updateMany({
        where: {
          id: studentId,
          teacherId: teacher.id,
        },

        data: {
          name,

          phone: phone || null,

          ...(email ? { email } : {}),

          ...(preferredName !== undefined
            ? {
                preferredName:
                  preferredName || null,
              }
            : {}),

          ...(dateOfBirth !== undefined
            ? {
                dateOfBirth: dateOfBirth
                  ? new Date(
                      `${dateOfBirth}T00:00:00.000Z`,
                    )
                  : null,
              }
            : {}),

          ...(timeZone !== undefined
            ? {
                timeZone: timeZone || null,
              }
            : {}),

          ...(learningLanguage !== undefined
            ? {
                learningLanguage:
                  learningLanguage || null,
              }
            : {}),

          ...(proficiencyLevel !== undefined
            ? {
                proficiencyLevel:
                  proficiencyLevel || null,
              }
            : {}),

          ...(learningGoals !== undefined
            ? {
                learningGoals:
                  learningGoals || null,
              }
            : {}),

          ...(guardianName !== undefined
            ? {
                guardianName:
                  guardianName || null,
              }
            : {}),

          ...(guardianEmail !== undefined
            ? {
                guardianEmail:
                  guardianEmail || null,
              }
            : {}),

          ...(guardianPhone !== undefined
            ? {
                guardianPhone:
                  guardianPhone || null,
              }
            : {}),
        },
      });

    if (updated.count !== 1) {
      return {
        success: false as const,
        message: "Student not found.",
      };
    }

    return {
      success: true as const,
    };
  } catch {
    return {
      success: false as const,
      message: "Unable to update student.",
    };
  }
}

export type ManagedStudent =
  Awaited<ReturnType<typeof getStudents>>[number];


export async function updateStudentLearningText(studentId: string, field: "learningGoals" | "currentFocus", value: string) {
  const teacher = await requireTeacher();
  if (!studentId || (field !== "learningGoals" && field !== "currentFocus") || typeof value !== "string" || value.length > 5000) {
    return { success: false as const, message: "Invalid learning information." };
  }
  try {
    const data = field === "learningGoals" ? { learningGoals: value.trim() || null } : { currentFocus: value.trim() || null };
    const result = await prisma.student.updateMany({ where: { id: studentId, teacherId: teacher.id }, data });
    if (result.count !== 1) return { success: false as const, message: "Student not found." };
    return { success: true as const, message: field === "learningGoals" ? "Learning goals saved successfully." : "Current focus saved successfully." };
  } catch {
    return { success: false as const, message: "Unable to save learning information. Please try again." };
  }
}
