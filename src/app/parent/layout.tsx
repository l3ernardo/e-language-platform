
import type { ReactNode } from "react";
import { Suspense } from "react";

import { requireParentWorkspaceAccess } from "@/lib/guardians/parent-workspace";
import { LogoutButton } from "@/app/dashboard/logout-button";

async function ParentWorkspace({
  children,
}: {
  children: ReactNode;
}) {
  const parent = await requireParentWorkspaceAccess();

  return (
    <div className="min-h-screen bg-neutral-50 font-sans text-neutral-950 dark:bg-neutral-950 dark:text-neutral-100">
      <header className="flex min-h-16 items-center justify-between gap-4 border-b border-neutral-200 bg-white px-5 dark:border-neutral-800 dark:bg-neutral-950 sm:px-8">
        <h1 className="text-lg font-semibold">Parent Workspace</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm text-neutral-700 dark:text-neutral-300">
            {parent.name}
          </span>
          <LogoutButton />
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl space-y-8 px-5 py-8 sm:px-8 sm:py-10">
        {children}
      </main>
    </div>
  );
}

function ParentWorkspaceFallback() {
  return (
    <div className="min-h-screen bg-neutral-50 p-8 dark:bg-neutral-950">
      <div className="mx-auto max-w-5xl animate-pulse space-y-6">
        <div className="h-16 rounded-lg bg-neutral-200 dark:bg-neutral-800" />
        <div className="h-8 w-1/3 rounded bg-neutral-200 dark:bg-neutral-800" />
        <div className="h-40 rounded-lg bg-neutral-200 dark:bg-neutral-800" />
      </div>
    </div>
  );
}

export default function ParentLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<ParentWorkspaceFallback />}>
      <ParentWorkspace>{children}</ParentWorkspace>
    </Suspense>
  );
}
