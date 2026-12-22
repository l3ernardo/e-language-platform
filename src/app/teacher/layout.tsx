
import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { TEACHER_SIDEBAR_COOKIE, parseTeacherSidebarPreference } from "@/lib/dashboard/teacher-navigation-preference";

import { TeacherWorkspaceShell } from "@/app/teacher/components/teacher-workspace-shell";
import { requireTeacherWorkspaceAccess } from "@/app/teacher/teacher-workspace-access";

export default function TeacherLayout({
  children,
}: LayoutProps<"/teacher">) {
  return (
    <Suspense fallback={<WorkspaceLoadingFallback />}>
      <AuthenticatedTeacherWorkspace>
        {children}
      </AuthenticatedTeacherWorkspace>
    </Suspense>
  );
}

async function AuthenticatedTeacherWorkspace({
  children,
}: {
  children: ReactNode;
}) {
  await connection();

  const user = await requireTeacherWorkspaceAccess();
  const cookieStore = await cookies();
  const initialSidebarExpanded = parseTeacherSidebarPreference(cookieStore.get(TEACHER_SIDEBAR_COOKIE)?.value);

  return (
    <TeacherWorkspaceShell
      displayName={user.name}
      isTeacher={user.role === "TEACHER"}
      initialSidebarExpanded={initialSidebarExpanded}
    >
      {children}
    </TeacherWorkspaceShell>
  );
}

function WorkspaceLoadingFallback() {
  return (
    <main
      aria-busy="true"
      className="min-h-screen bg-neutral-50 p-6 font-sans text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100"
    >
      <p role="status">Loading Teacher Workspace...</p>
    </main>
  );
}
