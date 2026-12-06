import { Suspense, type ReactNode } from "react";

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

  return (
    <StudentWorkspaceShell displayName={user.name}>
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
