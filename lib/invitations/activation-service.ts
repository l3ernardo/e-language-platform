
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

  const invitation = await prisma.invitation.findUnique({
    where: { tokenHash },
    select: {
      id: true,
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

  try {
    await prisma.$transaction(async (tx) => {
      const claimed = await tx.invitation.updateMany({
        where: {
          id: invitation.id,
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

      const current = await tx.invitation.findUniqueOrThrow({
        where: { id: invitation.id },
        include: {
          user: {
            select: {
              id: true,
              role: true,
              banned: true,
            },
          },
        },
      });

      if (
        current.user.role !== "TEACHER" ||
        current.user.banned
      ) {
        throw new Error("Invalid account.");
      }

      const existingCredential = await tx.account.findFirst({
        where: {
          userId: current.userId,
          providerId: "credential",
        },
      });

      if (existingCredential) {
        throw new Error("Account already activated.");
      }

      await tx.account.create({
        data: {
          id: randomUUID(),
          userId: current.userId,
          accountId: current.userId,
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
