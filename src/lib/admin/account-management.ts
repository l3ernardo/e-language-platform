
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "./require-admin";

const accountActionSchema = z.object({
  userId: z.string().min(1).max(128),
  operation: z.enum(["SUSPEND", "REACTIVATE"]),
});

export async function manageAccount(input: unknown) {
  const admin = await requireAdmin();

  const parsed = accountActionSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Invalid account operation.",
    };
  }

  const { userId, operation } = parsed.data;

  if (userId === admin.id) {
    return {
      success: false,
      message: "You cannot modify your own account.",
    };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const updated = await tx.user.updateMany({
        where: {
          id: userId,
          role: {
            in: ["TEACHER", "STUDENT"],
          },
        },
        data:
          operation === "SUSPEND"
            ? {
                banned: true,
                banReason: "Administrative suspension",
                banExpires: null,
              }
            : {
                banned: false,
                banReason: null,
                banExpires: null,
              },
      });

      if (updated.count !== 1) {
        throw new Error("Account operation not permitted.");
      }

      await tx.session.deleteMany({
        where: { userId },
      });

      if (operation === "SUSPEND") {
        await tx.invitation.deleteMany({
          where: { userId },
        });
      }
    });

    return {
      success: true,
      message:
        operation === "SUSPEND"
          ? "Account suspended."
          : "Account reactivated.",
    };
  } catch {
    return {
      success: false,
      message: "Unable to update the account.",
    };
  }
}
