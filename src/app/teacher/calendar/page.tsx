
import Link from "next/link";
import { Suspense } from "react";

import { AvailabilityCalendar } from "@/app/teacher/calendar/availability-calendar";
import { getSchedulingSettings } from "@/lib/scheduling/availability-service";

async function TeacherCalendarContent() {
  const settings = await getSchedulingSettings();

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h2 className="text-2xl font-semibold tracking-tight">
            Schedule Workspace
          </h2>

          <p className="max-w-3xl text-sm leading-6 text-neutral-700 dark:text-neutral-300">
            Manage your teaching availability,
            scheduled lessons and lesson drafts.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            className="rounded-md border border-neutral-300 px-4 py-2.5 text-sm font-medium dark:border-neutral-700"
            href="/teacher/calendar/availability"
          >
            Manage availability
          </Link>

          {settings.timeZone && (
            <Link
              className="rounded-md bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 dark:bg-white dark:text-neutral-900"
              href="/teacher/calendar/lessons/new"
            >
              Book Live Class
            </Link>
          )}
        </div>
      </header>

      {settings.timeZone ? (
        <section
          aria-labelledby="calendar-heading"
          className="space-y-4 rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900 sm:p-6"
        >
          <div className="space-y-1">
            <h3
              className="text-lg font-semibold"
              id="calendar-heading"
            >
              Weekly and monthly view
            </h3>

            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              All times use {settings.timeZone}.
              Select a lesson to view its details.
            </p>

            <p className="text-xs text-neutral-500">
              Availability blocks indicate configured
              teaching hours, not guaranteed bookable
              time. Draft lessons do not reserve
              availability.
            </p>
          </div>

          <AvailabilityCalendar
            timeZone={settings.timeZone}
          />
        </section>
      ) : (
        <section
          aria-labelledby="calendar-empty-heading"
          className="rounded-lg border border-dashed border-neutral-300 bg-white p-8 text-center dark:border-neutral-700 dark:bg-neutral-900"
        >
          <h3
            className="text-lg font-semibold"
            id="calendar-empty-heading"
          >
            Set your time zone to get started
          </h3>

          <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-neutral-600 dark:text-neutral-400">
            Confirm the time zone used for your
            recurring schedule and date-specific
            availability.
          </p>

          <Link
            className="mt-5 inline-flex rounded-md bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white dark:bg-white dark:text-neutral-900"
            href="/teacher/calendar/availability"
          >
            Configure availability
          </Link>
        </section>
      )}
    </div>
  );
}

export default function TeacherCalendarPage() {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          className="p-6 text-sm text-neutral-500"
        >
          Loading calendar...
        </div>
      }
    >
      <TeacherCalendarContent />
    </Suspense>
  );
}
