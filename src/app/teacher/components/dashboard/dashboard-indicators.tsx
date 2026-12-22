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
      className="grid min-w-0 gap-3.5 @min-[36rem]:grid-cols-2"
    >
      {indicators.map((indicator) => (
        <Link
          key={indicator.label}
          href={indicator.href}
          className="group flex min-w-0 flex-wrap items-center gap-3 rounded-xl border border-brand-border bg-white p-4 transition-colors hover:border-brand-violet focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-800 dark:bg-neutral-900 sm:p-[18px]"
        >
          <div className={indicator.highlighted
            ? "shrink-0 rounded-lg bg-[#fbf0d8] p-3 text-[#79510e] dark:bg-amber-950 dark:text-amber-300"
            : "shrink-0 rounded-lg bg-[#eeebfa] p-3 text-[#5141a5] dark:bg-[#28213e] dark:text-violet-200"}>
            <IndicatorIcon type={indicator.icon} />
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="text-xs text-brand-muted dark:text-neutral-400">{indicator.label}</p>
            <p className="break-words text-3xl leading-tight font-bold tracking-tight tabular-nums text-brand-deep-navy dark:text-neutral-100">{indicator.value}</p>
          </div>
          <span className="ml-auto text-xs font-bold text-[#5141a5] dark:text-violet-300">
            {indicator.description} <span aria-hidden="true">›</span>
          </span>
        </Link>
      ))}
    </section>
  );
}
