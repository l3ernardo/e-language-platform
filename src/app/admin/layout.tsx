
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
        <main aria-busy="true" className="p-6">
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