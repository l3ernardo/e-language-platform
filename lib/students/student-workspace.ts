import { cache } from "react";
import { redirect } from "next/navigation";

import { getCurrentUserState } from "@/lib/auth-authorization";
import { prisma } from "@/lib/prisma";

export const requireStudentWorkspaceAccess = cache(async () => {
  const currentUser = await getCurrentUserState();

  if (currentUser.status === "unauthenticated") {
    redirect("/sign-in");
  }

  if (
    currentUser.status === "suspended" ||
    currentUser.user.role !== "STUDENT"
  ) {
    redirect("/unauthorized");
  }

  const { user } = currentUser;

  const student = await prisma.student.findUnique({
    where: {
      userId: user.id,
    },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      status: true,
      teacherId: true,
    },
  });

  if (!student || student.status !== "ACTIVE") {
    redirect("/unauthorized");
  }

  return { user, student };
});
