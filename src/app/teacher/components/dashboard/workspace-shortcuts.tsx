import Link from "next/link";

type WorkspaceIconName =
  | "library"
  | "calendar"
  | "students"
  | "transcripts";

const shortcuts = [
  {
    title: "Content Library",
    description: "Manage your learning resources",
    href: "/teacher/content",
    icon: "library",
  },
  {
    title: "Calendar",
    description: "Organize your teaching schedule",
    href: "/teacher/calendar",
    icon: "calendar",
  },
  {
    title: "My Students",
    description: "Manage your student profiles",
    href: "/teacher/students",
    icon: "students",
  },
  {
    title: "Transcripts",
    description: "Upload and review lesson transcripts",
    href: "/teacher/transcripts",
    icon: "transcripts",
  },
] as const;

function WorkspaceIcon({
  name,
}: {
  name: WorkspaceIconName;
}) {
  return (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {name === "library" && (
        <>
          <path d="M4 6v14M9 6v14M14 6v14" />
          <path d="m18 6 3 13" />
          <path d="M3 20h19" />
        </>
      )}

      {name === "calendar" && (
        <>
          <rect
            x="3"
            y="5"
            width="18"
            height="16"
            rx="2"
          />
          <path d="M16 3v4M8 3v4M3 10h18" />
          <path d="M8 14h2M14 14h2M8 17h2" />
        </>
      )}

      {name === "transcripts" && (
        <>
          <path d="M6 3h8l4 4v14H6z" />
          <path d="M14 3v5h5M9 12h6M9 16h6" />
        </>
      )}

      {name === "students" && (
        <>
          <circle cx="9" cy="8" r="3" />
          <path d="M3 20v-2a6 6 0 0 1 12 0v2" />
          <path d="M16 5a3 3 0 0 1 0 6" />
          <path d="M17 15a5 5 0 0 1 4 5" />
        </>
      )}
    </svg>
  );
}

export function WorkspaceShortcuts() {
  return (
    <section
      aria-labelledby="workspace-shortcuts-heading"
      className="space-y-4"
    >
      <h2
        id="workspace-shortcuts-heading"
        className="text-base font-bold text-brand-deep-navy dark:text-neutral-100"
      >
        Your workspace
      </h2>

      <div className="grid min-w-0 gap-3.5 @min-[36rem]:grid-cols-2 @min-[54rem]:grid-cols-4">
        {shortcuts.map((shortcut) => (
          <Link
            key={shortcut.href}
            href={shortcut.href}
            className="group flex min-w-0 items-center gap-3 rounded-xl border border-brand-border bg-white p-4 transition-colors hover:border-brand-violet focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-800 dark:bg-neutral-900"
          >
            <div className="shrink-0 rounded-lg bg-[#eeebfa] p-2.5 text-[#5141a5] dark:bg-[#28213e] dark:text-violet-200">
              <WorkspaceIcon name={shortcut.icon} />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <h3 className="break-words text-sm font-bold text-brand-deep-navy dark:text-neutral-100">{shortcut.title}</h3>
              <p className="text-xs leading-5 text-brand-muted dark:text-neutral-400">{shortcut.description}</p>
            </div>
            <span aria-hidden="true" className="shrink-0 text-lg font-bold text-[#5141a5] dark:text-violet-300">›</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
