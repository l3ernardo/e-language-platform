import { redirect } from "next/navigation";

import { getCurrentUserState } from "@/lib/auth-authorization";
import { prisma } from "@/lib/prisma";
import { getWorkspaceDestination } from "@/lib/workspace-routing";

export async function resolveDashboardRoute(): Promise<never> {
  const currentUser = await getCurrentUserState();

  if (currentUser.status === "unauthenticated") {
    return redirect("/sign-in");
  }

  if (currentUser.status === "suspended") {
    return redirect("/unauthorized");
  }

  let studentProfileStatus: string | null = null;

  if (currentUser.user.role === "STUDENT") {
    const student = await prisma.student.findUnique({
      where: {
        userId: currentUser.user.id,
      },
      select: {
        status: true,
      },
    });

    studentProfileStatus = student?.status ?? null;
  }

  return redirect(
    getWorkspaceDestination(
      currentUser.user.role,
      studentProfileStatus,
    ),
  );
}
