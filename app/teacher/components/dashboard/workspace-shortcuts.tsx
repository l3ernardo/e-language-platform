import { CardLink, IconCircle } from "@/app/components/ui/primitives";

type WorkspaceIconName =
  | "library"
  | "calendar"
  | "students";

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
        className="text-lg font-semibold"
      >
        Your workspace
      </h2>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {shortcuts.map((shortcut) => (
          <CardLink
            key={shortcut.href}
            href={shortcut.href}
            className="flex min-w-0 flex-col gap-4"
          >
            <div className="flex items-center justify-between gap-3">
              <IconCircle tone="soft">
                <WorkspaceIcon
                  name={shortcut.icon}
                />
              </IconCircle>

              <span
                aria-hidden="true"
                className="text-neutral-500 transition-transform motion-safe:group-hover:translate-x-1"
              >
                →
              </span>
            </div>

            <div className="space-y-1">
              <h3 className="text-sm font-semibold">
                {shortcut.title}
              </h3>

              <p className="text-xs leading-5 text-neutral-500">
                {shortcut.description}
              </p>
            </div>
          </CardLink>
        ))}
      </div>
    </section>
  );
}