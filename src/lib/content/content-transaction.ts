
import { prisma } from "@/lib/prisma";

import type {
  Prisma,
} from "@/app/generated/prisma/client";

import {
  ContentServiceError,
} from "./content-service-errors";

export type ContentTransaction =
  Prisma.TransactionClient;

/**
 * All Content Library mutations use this boundary.
 *
 * Teacher-level serialization is intentional
 * for the single-teacher pilot.
 */
export async function runContentTransaction<T>(
  teacherId: string,

  operation: (
    transaction: ContentTransaction,
  ) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(
    async (transaction) => {
      const users =
        await transaction.$queryRaw<
          {
            id: string;
            role: string;
            banned: boolean | null;
            banExpires: Date | null;
          }[]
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

      const user = users[0];

      if (!user || user.role !== "TEACHER") {
        throw new ContentServiceError(
          "FORBIDDEN",
          "Teacher access is required.",
        );
      }

      const suspended =
        Boolean(user.banned) &&
        (
          user.banExpires === null ||
          user.banExpires >= new Date()
        );

      if (suspended) {
        throw new ContentServiceError(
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
