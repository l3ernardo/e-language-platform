
import { randomBytes } from "node:crypto";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { requireTeacher } from "@/lib/students/require-teacher";

import { hashInvitationToken } from "./invitation-service";

const studentIdSchema = z.string().uuid();

const INVITATION_DURATION = 24 * 60 * 60 * 1000;

export async function generateStudentInvitation(
  studentId: string,
) {
  const teacher = await requireTeacher();

  if (!studentIdSchema.safeParse(studentId).success) {
    return {
      success: false as const,
      message: "Invalid student identifier.",
    };
  }

  const baseUrl = process.env.BETTER_AUTH_URL;

  if (!baseUrl) {
    return {
      success: false as const,
      message: "Application URL is not configured.",
    };
  }

  try {
    const activationUrl = new URL("/activate", baseUrl);

    const token = randomBytes(32).toString("hex");
    const tokenHash = hashInvitationToken(token);

    const expiresAt = new Date(
      Date.now() + INVITATION_DURATION,
    );

    activationUrl.searchParams.set("token", token);

    return await prisma.$transaction(async (tx) => {
      const target = await tx.student.findFirst({
        where: {
          id: studentId,
          teacherId: teacher.id,
          status: "ACTIVE",
        },
        select: {
          userId: true,
        },
      });

      if (!target?.userId) {
        return {
          success: false as const,
          message: "Eligible student account not found.",
        };
      }

      // Lock the account first.
      const lockedUsers = await tx.$queryRaw<
        { id: string }[]
      >`
        SELECT "id"
        FROM "user"
        WHERE "id" = ${target.userId}
        FOR UPDATE
      `;

      if (lockedUsers.length !== 1) {
        throw new Error("Invalid account.");
      }

      // Lock the academic profile second.
      const lockedStudents = await tx.$queryRaw<
        { id: string }[]
      >`
        SELECT "id"
        FROM "Student"
        WHERE "id" = ${studentId}
        FOR UPDATE
      `;

      if (lockedStudents.length !== 1) {
        throw new Error("Invalid student profile.");
      }

      // Recheck ownership and eligibility after locking.
      const student = await tx.student.findFirst({
        where: {
          id: studentId,
          teacherId: teacher.id,
          userId: target.userId,
          status: "ACTIVE",
        },
        select: {
          user: {
            select: {
              id: true,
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
          teacher: {
            select: {
              role: true,
              banned: true,
              banExpires: true,
            },
          },
        },
      });

      const user = student?.user;
      const owner = student?.teacher;

      if (
        !user ||
        user.role !== "STUDENT" ||
        !owner ||
        owner.role !== "TEACHER"
      ) {
        return {
          success: false as const,
          message: "Eligible student account not found.",
        };
      }

      const now = new Date();

      const suspended =
        Boolean(user.banned) &&
        (!user.banExpires || user.banExpires >= now);

      const teacherSuspended =
        Boolean(owner.banned) &&
        (!owner.banExpires || owner.banExpires >= now);

      if (suspended || teacherSuspended) {
        return {
          success: false as const,
          message: "Account access is restricted.",
        };
      }

      if (user.accounts.length > 0) {
        return {
          success: false as const,
          message: "This account is already activated.",
        };
      }

      await tx.invitation.upsert({
        where: {
          userId: user.id,
        },
        create: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
        update: {
          tokenHash,
          expiresAt,
          consumedAt: null,
        },
      });

      return {
        success: true as const,
        message: "Invitation generated successfully.",
        url: activationUrl.toString(),
        expiresAt: expiresAt.toISOString(),
      };
    });
  } catch {
    return {
      success: false as const,
      message: "Unable to generate student invitation.",
    };
  }
}
