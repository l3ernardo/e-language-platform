
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "./require-admin";

const changeRoleSchema = z.object({
  userId: z.string().min(1).max(128),
  role: z.enum(["TEACHER", "STUDENT"]),
});

export async function changeUserRole(input: unknown) {
  const admin = await requireAdmin();

  const parsed = changeRoleSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Invalid role change request.",
    };
  }

  const { userId, role } = parsed.data;

  if (userId === admin.id) {
    return {
      success: false,
      message: "You cannot change your own role.",
    };
  }

  try {
    await prisma.$transaction(
      async (tx) => {
        const updated = await tx.user.updateMany({
          where: {
            id: userId,

            role: {
              in: ["TEACHER", "STUDENT"],
              not: role,
            },

            OR: [
              { banned: false },
              { banned: null },
            ],

            accounts: {
              none: {
                providerId: "credential",
              },
            },

            // Protect linked academic student profiles.
            studentProfile: {
              is: null,
            },

            // Protect teacher-owned student records.
            students: {
              none: {},
            },

            // Protect teacher scheduling records.
            schedulingPreferences: {
              is: null,
            },
          },

          data: {
            role,
          },
        });

        if (updated.count !== 1) {
          throw new Error("Role change not permitted.");
        }

        await tx.session.deleteMany({
          where: { userId },
        });

        await tx.invitation.deleteMany({
          where: { userId },
        });
      },
      {
        isolationLevel: "Serializable",
      },
    );

    return {
      success: true,
      message: "Account role updated successfully.",
    };
  } catch {
    return {
      success: false,
      message:
        "Role change denied. Only unactivated, non-suspended accounts without academic or scheduling relationships can change roles.",
    };
  }
}
