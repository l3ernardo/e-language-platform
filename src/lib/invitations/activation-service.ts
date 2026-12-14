
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { hashInvitationToken } from "./invitation-service";

const activationSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/),
  password: z.string().min(12).max(128),
});

export async function activateAccount(input: unknown) {
  const parsed = activationSchema.safeParse(input);

  if (!parsed.success) {
    return { success: false };
  }

  const { token, password } = parsed.data;
  const tokenHash = hashInvitationToken(token);

  try {
    const invitation = await prisma.invitation.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        consumedAt: true,
        expiresAt: true,
      },
    });

    if (
      !invitation ||
      invitation.consumedAt ||
      invitation.expiresAt <= new Date()
    ) {
      return { success: false };
    }

    const passwordHash = await hashPassword(password);

    await prisma.$transaction(async (tx) => {
      // Lock the account before modifying its invitation.
      const lockedUsers = await tx.$queryRaw<
        { id: string }[]
      >`
        SELECT "id"
        FROM "user"
        WHERE "id" = ${invitation.userId}
        FOR UPDATE
      `;

      if (lockedUsers.length !== 1) {
        throw new Error("Invalid account.");
      }

      const user = await tx.user.findUnique({
        where: {
          id: invitation.userId,
        },
        select: {
          id: true,
          role: true,
          banned: true,
          banExpires: true,
          studentProfile: {
            select: {
              id: true,
            },
          },
        },
      });

      if (!user) {
        throw new Error("Invalid account.");
      }

      const now = new Date();

      const suspended =
        Boolean(user.banned) &&
        (!user.banExpires || user.banExpires >= now);

      if (suspended) {
        throw new Error("Account suspended.");
      }

      if (
        user.role !== "TEACHER" &&
        user.role !== "STUDENT"
      ) {
        throw new Error("Invalid account role.");
      }

      // Student-specific eligibility checks.
      if (user.role === "STUDENT") {
        if (!user.studentProfile) {
          throw new Error("Student profile not found.");
        }

        const lockedStudents = await tx.$queryRaw<
          { id: string }[]
        >`
          SELECT "id"
          FROM "Student"
          WHERE "id" = ${user.studentProfile.id}
          FOR UPDATE
        `;

        if (lockedStudents.length !== 1) {
          throw new Error("Student profile not found.");
        }

        const student = await tx.student.findFirst({
          where: {
            id: user.studentProfile.id,
            userId: user.id,
            status: "ACTIVE",
          },
          select: {
            teacher: {
              select: {
                role: true,
                banned: true,
                banExpires: true,
              },
            },
          },
        });

        const teacher = student?.teacher;

        if (!teacher || teacher.role !== "TEACHER") {
          throw new Error("Invalid student ownership.");
        }

        const teacherSuspended =
          Boolean(teacher.banned) &&
          (!teacher.banExpires ||
            teacher.banExpires >= new Date());

        if (teacherSuspended) {
          throw new Error("Teacher account suspended.");
        }
      }

      const existingCredential = await tx.account.findFirst({
        where: {
          userId: user.id,
          providerId: "credential",
        },
        select: {
          id: true,
        },
      });

      if (existingCredential) {
        throw new Error("Account already activated.");
      }

      // Atomically consume the current invitation.
      const claimed = await tx.invitation.updateMany({
        where: {
          id: invitation.id,
          userId: user.id,
          tokenHash,
          consumedAt: null,
          expiresAt: {
            gt: new Date(),
          },
        },
        data: {
          consumedAt: new Date(),
        },
      });

      if (claimed.count !== 1) {
        throw new Error("Invalid invitation.");
      }

      // Create the Better Auth credential.
      await tx.account.create({
        data: {
          id: randomUUID(),
          userId: user.id,
          accountId: user.id,
          providerId: "credential",
          password: passwordHash,
        },
      });
    });

    return { success: true };
  } catch {
    return { success: false };
  }
}
