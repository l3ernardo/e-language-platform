
import { prisma } from "@/lib/prisma";

import {
  createStudentSchema,
  updateStudentSchema,
} from "@/lib/validations/student.schema";

import { requireTeacher } from "./require-teacher";


const studentSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  status: true,
  userId: true,
  createdAt: true,
  updatedAt: true,

  user: {
    select: {
      role: true,
      banned: true,
      banExpires: true,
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

export async function getStudent(studentId: string) {
  const teacher = await requireTeacher();

  return prisma.student.findFirst({
    where: {
      id: studentId,
      teacherId: teacher.id,
    },
    select: studentSelect,
  });
}

export async function createStudent(input: unknown) {
  const teacher = await requireTeacher();

  const parsed = createStudentSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false as const,
      message: "Please provide valid student information.",
    };
  }

  const { name, email, phone } = parsed.data;

  try {
    const student = await prisma.student.create({
      data: {
        name,
        email: email || null,
        phone: phone || null,
        teacherId: teacher.id,
        status: "ACTIVE",
      },
      select: studentSelect,
      
    });

    return {
      success: true as const,
      student,
    };
} catch (error) {
  console.error("[Student Management] Registration failed:", error);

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

  const parsed = updateStudentSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false as const,
      message: "Invalid student information.",
    };
  }

  const { name, email, phone, status } = parsed.data;

  try {
    const updated = await prisma.student.updateMany({
      where: {
        id: studentId,
        teacherId: teacher.id,
      },
      data: {
        name,
        email: email || null,
        phone: phone || null,
        status,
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
