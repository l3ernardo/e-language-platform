import type { ReactNode } from "react";

import { requireParentWorkspaceAccess } from "@/lib/guardians/parent-workspace";
import { LogoutButton } from "@/app/dashboard/logout-button";

export default async function ParentLayout({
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
