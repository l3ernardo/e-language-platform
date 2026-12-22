import type { ReactNode } from "react";
import { Suspense } from "react";

import { requireParentWorkspaceAccess } from "@/lib/guardians/parent-workspace";
import { ParentWorkspaceShell } from "./parent-workspace-shell";

async function ParentWorkspace({ children }: { children: ReactNode }) {
  const parent = await requireParentWorkspaceAccess();
  return <ParentWorkspaceShell displayName={parent.name}>{children}</ParentWorkspaceShell>;
}

function ParentWorkspaceFallback() {
  return <main aria-busy="true" className="min-h-screen bg-white p-6 font-sans text-brand-text dark:bg-neutral-950 dark:text-neutral-100"><p role="status">Loading Family Portal...</p></main>;
}

export default function ParentLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={<ParentWorkspaceFallback />}><ParentWorkspace>{children}</ParentWorkspace></Suspense>;
}
