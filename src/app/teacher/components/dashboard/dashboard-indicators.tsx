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
          className="group flex min-w-0 flex-col justify-between gap-5 rounded-xl border border-brand-border bg-white p-5 transition-colors hover:border-brand-violet focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-800 dark:bg-neutral-900 sm:p-6"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-3">
              <p className="text-sm font-medium text-brand-muted dark:text-neutral-400">
                {indicator.label}
              </p>

              <p className="break-words text-4xl font-semibold tracking-tight text-brand-deep-navy tabular-nums sm:text-5xl dark:text-neutral-100">
                {indicator.value}
              </p>
            </div>

            <div
              className={
                indicator.highlighted
                  ? "shrink-0 rounded-xl bg-amber-50 p-3 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                  : "shrink-0 rounded-xl bg-brand-surface p-3 text-brand-violet dark:bg-neutral-800 dark:text-neutral-200"
              }
            >
              <IndicatorIcon
                type={indicator.icon}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 text-sm text-brand-muted dark:text-neutral-400">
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