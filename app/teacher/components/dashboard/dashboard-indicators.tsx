import Link from "next/link";

type DashboardIndicatorsProps = {
  activeStudents: number;
  pendingActionsCount: number;
};

function IndicatorIcon({
  type,
}: {
  type: "students" | "pending";
}) {
  return (
    <svg
      aria-hidden="true"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {type === "students" ? (
        <>
          <circle cx="9" cy="8" r="3" />

          <path d="M3 20v-2a6 6 0 0 1 12 0v2" />

          <path d="M16 5a3 3 0 0 1 0 6" />

          <path d="M17 15a5 5 0 0 1 4 5" />
        </>
      ) : (
        <>
          <rect
            x="5"
            y="4"
            width="14"
            height="17"
            rx="2"
          />

          <path d="M9 4V2h6v2" />

          <path d="m8 11 2 2 5-5" />

          <path d="M8 17h8" />
        </>
      )}
    </svg>
  );
}

export function DashboardIndicators({
  activeStudents,
  pendingActionsCount,
}: DashboardIndicatorsProps) {
  const indicators = [
    {
      label: "Active students",
      value: activeStudents,
      description: "View active students",
      href: "/teacher/students?status=ACTIVE",
      icon: "students" as const,
      highlighted: false,
    },
    {
      label: "Pending actions",
      value: pendingActionsCount,
      description: "Needs your attention",
      href: "#needs-your-attention",
      icon: "pending" as const,
      highlighted: pendingActionsCount > 0,
    },
  ];

  return (
    <section
      aria-label="Dashboard indicators"
      className="grid gap-4 sm:grid-cols-2"
    >
      {indicators.map((indicator) => (
        <Link
          key={indicator.label}
          href={indicator.href}
          className="group flex min-w-0 flex-col justify-between gap-5 rounded-xl border border-workspace-border border-b-4 border-b-brand-accent bg-workspace-surface p-5 transition-colors hover:border-brand hover:border-b-brand-accent focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-neutral-800 dark:border-b-brand-accent dark:bg-neutral-900 dark:hover:border-neutral-600 dark:hover:border-b-brand-accent sm:p-6"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-3">
              <p className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
                {indicator.label}
              </p>

              <p className="break-words text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl">
                {indicator.value}
              </p>
            </div>

            <div
              className={
                indicator.highlighted
                  ? "shrink-0 rounded-full bg-brand-accent p-3 text-brand-on-accent dark:bg-brand-accent dark:text-brand-on-accent"
                  : "shrink-0 rounded-full bg-brand-charcoal p-3 text-white dark:bg-neutral-700 dark:text-white"
              }
            >
              <IndicatorIcon
                type={indicator.icon}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 text-sm text-neutral-600 dark:text-neutral-400">
            <span>
              {indicator.description}
            </span>

            <span
              aria-hidden="true"
              className="transition-transform motion-safe:group-hover:translate-x-1"
            >
              →
            </span>
          </div>
        </Link>
      ))}
    </section>
  );
}