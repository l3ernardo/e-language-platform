
import { Suspense, type ReactNode } from "react";

import { requirePermission } from "@/lib/auth-authorization";

import { AdminWorkspaceShell } from "./components/admin-workspace-shell";

async function AuthenticatedAdminWorkspace({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requirePermission(
    "administrative-functions",
  );

  return (
    <AdminWorkspaceShell displayName={user.name}>
      {children}
    </AdminWorkspaceShell>
  );
}

export default function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <main
          aria-busy="true"
          className="min-h-screen bg-brand-surface p-6 text-brand-text dark:bg-neutral-950 dark:text-neutral-100"
        >
          <p role="status">
            Loading Admin Workspace...
          </p>
        </main>
      }
    >
      <AuthenticatedAdminWorkspace>
        {children}
      </AuthenticatedAdminWorkspace>
    </Suspense>
  );
}