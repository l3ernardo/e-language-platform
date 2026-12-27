import { prisma } from "@/lib/prisma";
import { Suspense, type ReactNode } from "react";
import { cookies } from "next/headers";
import { STUDENT_SIDEBAR_COOKIE, parseStudentSidebarPreference } from "@/lib/students/student-navigation-preference";

import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";
import { StudentWorkspaceShell } from "./components/student-workspace-shell";

export default function StudentLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<StudentWorkspaceLoadingFallback />}>
      <AuthenticatedStudentWorkspace>
        {children}
      </AuthenticatedStudentWorkspace>
    </Suspense>
  );
}

async function AuthenticatedStudentWorkspace({
  children,
}: {
  children: ReactNode;
}) {
  const { user } = await requireStudentWorkspaceAccess();
  const photo = await prisma.user.findUnique({ where: { id: user.id }, select: { image: true } });
  const cookieStore = await cookies();
  const initialSidebarExpanded = parseStudentSidebarPreference(cookieStore.get(STUDENT_SIDEBAR_COOKIE)?.value);

  return (
    <StudentWorkspaceShell displayName={user.name} profileImage={photo?.image ?? null} initialSidebarExpanded={initialSidebarExpanded}>
      {children}
    </StudentWorkspaceShell>
  );
}

function StudentWorkspaceLoadingFallback() {
  return (
    <main
      aria-busy="true"
      className="min-h-screen bg-neutral-50 p-6 font-sans text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100"
    >
      <p role="status">Loading Student Workspace...</p>
    </main>
  );
}
