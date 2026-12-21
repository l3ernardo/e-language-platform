import { WorkspaceIcon, type WorkspaceIconName } from "./workspace-icons";

export type WorkspaceIdentity = "teacher" | "student" | "family";

const identities: Record<WorkspaceIdentity, { name: string; subtitle?: string; icon: WorkspaceIconName }> = {
  teacher: { name: "Teacher Space", icon: "Presentation" },
  student: { name: "Student Space", subtitle: "Learn & Grow", icon: "GraduationCap" },
  family: { name: "Family Portal", icon: "HeartHandshake" },
};

export function WorkspaceBrand({ workspace, collapsed = false }: { workspace: WorkspaceIdentity; collapsed?: boolean }) {
  const identity = identities[workspace];

  return (
    <div className="min-w-0 text-brand-deep-navy dark:text-neutral-100">
      <div className={`flex h-11 items-center text-xl font-bold tracking-tight ${collapsed ? "justify-center" : "px-2"}`}>
        <span className="sr-only">2Connect</span>
        <span aria-hidden="true" className="whitespace-nowrap">{collapsed ? "2C" : "2Connect"}</span>
      </div>
      {!collapsed && (
        <div className="mt-4 flex min-w-0 items-center gap-3 border-t border-brand-border px-2 pt-4 dark:border-neutral-800">
          <WorkspaceIcon name={identity.icon} className="size-6 shrink-0 text-brand-violet" />
          <div className="min-w-0">
            <p className="break-words text-sm font-semibold text-brand-deep-navy dark:text-neutral-100">{identity.name}</p>
            {identity.subtitle && <p className="break-words text-xs text-brand-muted dark:text-neutral-400">{identity.subtitle}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
