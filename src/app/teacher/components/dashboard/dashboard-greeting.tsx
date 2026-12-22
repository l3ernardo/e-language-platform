import Link from "next/link";

import { getDashboardGreeting } from "@/lib/dashboard/dashboard-date-utils";

type DashboardGreetingProps = {
  name: string;
  timeZone: string | null;
  isTeacher: boolean;
};

export function DashboardGreeting({
  name,
  timeZone,
  isTeacher,
}: DashboardGreetingProps) {
  const { greeting, localDate } =
    getDashboardGreeting(name, timeZone);

  return (
    <section
      aria-labelledby="welcome-heading"
      className="min-w-0 space-y-0.5"
    >
      <h1
        id="welcome-heading"
        className="break-words text-2xl leading-tight font-bold tracking-tight text-brand-deep-navy sm:text-[32px] dark:text-neutral-100"
      >
        {/[!?]$/.test(greeting) ? greeting : greeting + "!"}
      </h1>

      {localDate && (
        <p className="text-sm text-brand-muted dark:text-neutral-400">
          {localDate}
        </p>
      )}

      {!localDate && isTeacher && (
        <p className="text-sm text-brand-muted dark:text-neutral-400">
          <Link
            href="/teacher/calendar/availability"
            className="font-medium text-brand-deep-navy underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100"
          >
            Configure your time zone
          </Link>
          {" "}to personalize your dashboard.
        </p>
      )}
    </section>
  );
}