import type {
  Prisma,
} from "@/generated/prisma/client";

import { prisma } from "@/lib/prisma";

import {
  AssignmentServiceError,
} from "@/modules/assignments/application/assignment-errors";

export type AssignmentTransaction =
  Prisma.TransactionClient;

type LockedAccount = {
  id: string;
  role: string;
  banned: boolean | null;
  banExpires: Date | null;
};

export async function runTeacherAssignmentTransaction<T>(
  teacherId: string,
  operation: (
    transaction: AssignmentTransaction,
  ) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(
    async (transaction) => {
      const users =
        await transaction.$queryRaw<
          LockedAccount[]
        >`
          SELECT
            "id",
            "role",
            "banned",
            "banExpires"
          FROM "user"
          WHERE "id" = ${teacherId}
          FOR UPDATE
        `;

      const teacher = users[0];

      if (
        !teacher ||
        teacher.role !== "TEACHER"
      ) {
        throw new AssignmentServiceError(
          "FORBIDDEN",
          "Teacher access is required.",
        );
      }

      const suspended =
        Boolean(teacher.banned) &&
        (
          teacher.banExpires === null ||
          teacher.banExpires >= new Date()
        );

      if (suspended) {
        throw new AssignmentServiceError(
          "FORBIDDEN",
          "Teacher access is unavailable.",
        );
      }

      return operation(transaction);
    },
    {
      maxWait: 5000,
      timeout: 15000,
    },
  );
}

export async function runStudentAssignmentTransaction<T>(
  authenticatedUserId: string,
  operation: (
    transaction: AssignmentTransaction,
  ) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(
    async (transaction) => {
      const users =
        await transaction.$queryRaw<
          LockedAccount[]
        >`
          SELECT
            "id",
            "role",
            "banned",
            "banExpires"
          FROM "user"
          WHERE "id" = ${authenticatedUserId}
          FOR UPDATE
        `;

      const studentAccount = users[0];

      if (
        !studentAccount ||
        studentAccount.role !== "STUDENT"
      ) {
        throw new AssignmentServiceError(
          "FORBIDDEN",
          "Student access is required.",
        );
      }

      const suspended =
        Boolean(studentAccount.banned) &&
        (
          studentAccount.banExpires === null ||
          studentAccount.banExpires >= new Date()
        );

      if (suspended) {
        throw new AssignmentServiceError(
          "FORBIDDEN",
          "Student access is unavailable.",
        );
      }

      return operation(transaction);
    },
    {
      maxWait: 5000,
      timeout: 15000,
    },
  );
}
