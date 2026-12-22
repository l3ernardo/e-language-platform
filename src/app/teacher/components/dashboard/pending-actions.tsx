import Link from "next/link";

import type {
  DashboardPendingAction,
} from "@/lib/dashboard/teacher-dashboard-query";

type PendingActionsProps = {
  actions: DashboardPendingAction[];
  timeZone: string | null;
};

function formatScheduledTime(
  value: string,
  timeZone: string | null,
): string | null {
  if (!timeZone) {
    return null;
  }

  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone,
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(new Date(value));
  } catch {
    return null;
  }
}

function BookingRequestIcon() {
  return (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect
        x="3"
        y="5"
        width="18"
        height="16"
        rx="2"
      />
      <path d="M16 3v4M8 3v4M3 10h18" />
      <path d="M12 13v3l2 1" />
    </svg>
  );
}

function AllCaughtUpIcon() {
  return (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 3 3 5-6" />
    </svg>
  );
}

export function PendingActions({
  actions,
  timeZone,
}: PendingActionsProps) {
  return (
    <section
      id="needs-your-attention"
      aria-labelledby="pending-actions-heading"
      tabIndex={-1}
      className="min-w-0 scroll-mt-32 rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900 sm:scroll-mt-24 sm:p-[18px]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="pending-actions-heading"
          className="flex min-w-0 items-center gap-2 text-sm font-bold text-brand-deep-navy dark:text-neutral-100"
        >
          <span className="shrink-0 text-brand-violet dark:text-violet-300"><BookingRequestIcon /></span>
          Needs your attention
        </h2>

        {actions.length > 0 && (
          <span className="rounded-full bg-[#fbf0d8] px-3 py-1 text-xs font-bold text-[#79510e] dark:bg-amber-950 dark:text-amber-300">
            {actions.length} pending
          </span>
        )}
      </div>

      {actions.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <div className="rounded-full bg-green-50 p-3 text-green-700 dark:bg-green-950 dark:text-green-300">
            <AllCaughtUpIcon />
          </div>

          <p className="text-sm font-medium">
            You&apos;re all caught up
          </p>

          <p className="max-w-xs text-xs leading-5 text-brand-muted dark:text-neutral-400">
            No pending actions require your
            attention right now.
          </p>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-brand-border dark:divide-neutral-800">
          {actions.map((action) => {
            const scheduledTime =
              formatScheduledTime(
                action.scheduledAt,
                timeZone,
              );

            return (
              <li
                key={action.id}
                className="flex items-start gap-3 py-4"
              >
                <div className="shrink-0 rounded-lg bg-[#fbf0d8] p-2 text-[#79510e] dark:bg-amber-950 dark:text-amber-300">
                  <BookingRequestIcon />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-sm font-bold text-brand-deep-navy dark:text-neutral-100">
                    {action.title}
                  </p>

                  <p className="break-words text-xs leading-5 text-brand-muted dark:text-neutral-400">
                    {action.description}
                  </p>

                  {scheduledTime && (
                    <p className="text-xs text-brand-muted dark:text-neutral-400">
                      Class: {scheduledTime}
                    </p>
                  )}

                  <Link
                    href={action.href}
                    aria-label={`${action.actionLabel}: ${action.description}`}
                    className="inline-flex min-h-9 items-center gap-1 rounded-md text-xs font-bold text-[#5141a5] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-violet-300"
                  >
                    {action.actionLabel} <span aria-hidden="true">›</span>
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}