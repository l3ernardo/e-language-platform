
import { randomUUID } from "node:crypto";

import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { requireTeacher } from "./require-teacher";

const studentIdSchema = z.string().uuid();

const emailSchema = z.string()
  .trim()
  .toLowerCase()
  .email()
  .max(254);

export async function provisionStudentAccount(
  studentId: string,
) {
  const teacher = await requireTeacher();

  if (!studentIdSchema.safeParse(studentId).success) {
    return {
      success: false as const,
      message: "Invalid student identifier.",
    };
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const student = await tx.student.findFirst({
        where: {
          id: studentId,
          teacherId: teacher.id,
        },
      });

      if (!student) {
        return {
          success: false as const,
          message: "Student not found.",
        };
      }

      if (student.status !== "ACTIVE") {
        return {
          success: false as const,
          message: "Only active students can receive a platform account.",
        };
      }

      if (student.userId) {
        return {
          success: false as const,
          message: "This student already has a platform account.",
        };
      }

      const email = emailSchema.safeParse(student.email);

      if (!email.success) {
        return {
          success: false as const,
          message: "A valid email address is required.",
        };
      }

      const existingUser = await tx.user.findUnique({
        where: {
          email: email.data,
        },
        select: {
          id: true,
        },
      });

      if (existingUser) {
        return {
          success: false as const,
          message: "This email is already associated with a platform account.",
        };
      }

      const user = await tx.user.create({
        data: {
          id: randomUUID(),
          name: student.name,
          email: email.data,
          emailVerified: false,
          role: "STUDENT",
          banned: false,
        },
        select: {
          id: true,
        },
      });

      const linked = await tx.student.updateMany({
        where: {
          id: student.id,
          teacherId: teacher.id,
          userId: null,
          status: "ACTIVE",
          updatedAt: student.updatedAt,
        },
        data: {
          userId: user.id,
        },
      });

      if (linked.count !== 1) {
        throw new Error("Student account linking failed.");
      }

      return {
        success: true as const,
        message: "Student account created successfully.",
      };
    }, {
      isolationLevel: "Serializable",
    });
  } catch {
    return {
      success: false as const,
      message: "Unable to create student account.",
    };
  }
}
