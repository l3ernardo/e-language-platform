
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "./require-admin";
import { getAccountStatus } from "./account-status";

export async function getManagedUsers() {
  await requireAdmin();

  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      banned: true,
      banExpires: true,
      createdAt: true,
      accounts: {
        where: {
          providerId: "credential",
        },
        select: {
          id: true,
        },
      },
    },
    orderBy: [
      { createdAt: "desc" },
      { id: "asc" },
    ],
  });

  const now = new Date();

  return users.map((user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: getAccountStatus(user, now),
    createdAt: user.createdAt.toISOString(),
    hasCredential: user.accounts.length > 0,
  }));
}

export type ManagedUser =
  Awaited<ReturnType<typeof getManagedUsers>>[number];
