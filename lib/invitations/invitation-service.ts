
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin/require-admin";

const INVITATION_DURATION = 24 * 60 * 60 * 1000;

export function hashInvitationToken(token: string) {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

export async function generateTeacherInvitation(
  userId: string,
) {
  await requireAdmin();

  const baseUrl = process.env.BETTER_AUTH_URL;

  if (!baseUrl) {
    throw new Error("BETTER_AUTH_URL is not configured.");
  }

  const invitationUrl = new URL("/activate", baseUrl);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      banned: true,
      accounts: {
        where: {
          providerId: "credential",
        },
        select: {
          id: true,
        },
      },
    },
  });

  if (!user || user.role !== "TEACHER") {
    throw new Error("Invalid teacher account.");
  }

  if (user.banned) {
    throw new Error("Account is suspended.");
  }

  if (user.accounts.length > 0) {
    throw new Error("Account is already activated.");
  }

  const token = randomBytes(32).toString("hex");
  const tokenHash = hashInvitationToken(token);

  const expiresAt = new Date(
    Date.now() + INVITATION_DURATION,
  );

  await prisma.$transaction(async (tx) => {
    await tx.invitation.upsert({
      where: {
        userId: user.id,
      },
      update: {
        tokenHash,
        expiresAt,
        consumedAt: null,
      },
      create: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    const credential = await tx.account.findFirst({
      where: {
        userId: user.id,
        providerId: "credential",
      },
      select: { id: true },
    });

    if (credential) {
      throw new Error("Account is already activated.");
    }
  });

  invitationUrl.searchParams.set("token", token);

  return {
    url: invitationUrl.toString(),
    expiresAt,
  };
}
