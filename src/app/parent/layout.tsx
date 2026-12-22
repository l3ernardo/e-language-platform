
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
    <div className="min-h-screen bg-brand-surface font-sans text-brand-text dark:bg-neutral-950 dark:text-neutral-100">
      <header className="flex min-h-16 flex-wrap items-center justify-between gap-4 border-b border-brand-border bg-white px-5 dark:border-neutral-800 dark:bg-neutral-950 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <span className="shrink-0 text-sm font-bold tracking-tight text-brand-deep-navy dark:text-neutral-100">
            2Connect
          </span>
          <span
            aria-hidden="true"
            className="hidden h-6 w-px bg-brand-border dark:bg-neutral-700 sm:block"
          />
          <h1 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
            Parent Workspace
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-brand-muted dark:text-neutral-300">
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
    <div className="min-h-screen bg-brand-surface p-8 dark:bg-neutral-950">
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
