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
      className="space-y-2"
    >
      <h2
        id="welcome-heading"
        className="text-2xl font-semibold tracking-tight sm:text-3xl"
      >
        {greeting}
      </h2>

      {localDate && (
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          {localDate}
        </p>
      )}

      {!localDate && isTeacher && (
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          <Link
            href="/teacher/calendar/availability"
            className="underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Configure your time zone
          </Link>
          {" "}to personalize your dashboard.
        </p>
      )}
    </section>
  );
}