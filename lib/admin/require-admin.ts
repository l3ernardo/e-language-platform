
import { redirect } from "next/navigation";

import { requireRole } from "@/lib/auth-authorization";
import { prisma } from "@/lib/prisma";

export async function requireAdmin() {
  const sessionUser = await requireRole("ADMIN");

  const user = await prisma.user.findUnique({
    where: {
      id: sessionUser.id,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      banned: true,
      banExpires: true,
    },
  });

  if (!user || user.role !== "ADMIN") {
    redirect("/unauthorized");
  }

  const suspended =
    Boolean(user.banned) &&
    (!user.banExpires || user.banExpires >= new Date());

  if (suspended) {
    redirect("/unauthorized");
  }

  return user;
}