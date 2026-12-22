import type { ReactNode } from "react";
import { Suspense } from "react";

import { requireParentWorkspaceAccess } from "@/lib/guardians/parent-workspace";
import { ParentWorkspaceShell } from "./parent-workspace-shell";

async function ParentWorkspace({ children }: { children: ReactNode }) {
  const parent = await requireParentWorkspaceAccess();
  return <ParentWorkspaceShell name={parent.name ?? "Guardian"}>{children}</ParentWorkspaceShell>;
}

function ParentWorkspaceFallback() {
  return <div className="min-h-screen bg-brand-surface p-8 dark:bg-neutral-950"><div className="mx-auto max-w-5xl animate-pulse space-y-6"><div className="h-16 rounded-lg bg-neutral-200 dark:bg-neutral-800" /><div className="h-8 w-1/3 rounded bg-neutral-200 dark:bg-neutral-800" /><div className="h-40 rounded-lg bg-neutral-200 dark:bg-neutral-800" /></div></div>;
}

export default function ParentLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={<ParentWorkspaceFallback />}><ParentWorkspace>{children}</ParentWorkspace></Suspense>;
}
