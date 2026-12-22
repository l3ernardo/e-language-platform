
import Link from "next/link";
import { Suspense } from "react";

import { AvailabilityCalendar } from "@/app/teacher/calendar/availability-calendar";
import { getSchedulingSettings } from "@/lib/scheduling/availability-service";

async function TeacherCalendarContent() {
  const settings = await getSchedulingSettings();

  return (
    <div className="@container min-w-0 space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-brand-deep-navy dark:text-neutral-100">
            Calendar
          </h1>

          <p className="max-w-3xl text-sm leading-6 text-brand-muted dark:text-neutral-300">
            Manage your teaching schedule, availability and live classes.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            className="inline-flex min-h-11 items-center rounded-lg border border-brand-border bg-white px-4 dark:bg-neutral-900 py-2.5 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
            href="/teacher/calendar/availability"
          >
            Manage availability
          </Link>

          {settings.timeZone && (
            <Link
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-deep-navy px-4 py-2.5 text-sm font-medium text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
              href="/teacher/calendar/lessons/new"
            >
              <span aria-hidden="true" className="text-xl leading-none">+</span> Book live class
            </Link>
          )}
        </div>
      </header>

      {settings.timeZone ? (
        <section
          aria-labelledby="calendar-heading"
          className="min-w-0 space-y-4 rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900 sm:p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h2
                className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100"
                id="calendar-heading"
              >
                Teaching schedule
              </h2>

              <p className="text-sm text-brand-muted dark:text-neutral-400">
                Select a lesson to view its details.
              </p>
            </div>
            <span className="inline-flex items-center gap-2 rounded-lg bg-[#eeebfa] px-3 py-2 text-xs font-semibold text-[#5141a5] dark:bg-violet-950 dark:text-violet-200">
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
              {settings.timeZone}
            </span>
          </div>

          <AvailabilityCalendar
            timeZone={settings.timeZone}
          />
        </section>
      ) : (
        <section
          aria-labelledby="calendar-empty-heading"
          className="rounded-xl border border-dashed border-brand-border bg-white p-6 text-center sm:p-10 dark:border-neutral-700 dark:bg-neutral-900"
        >
          <h2
            className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100"
            id="calendar-empty-heading"
          >
            Set your time zone to get started
          </h2>

          <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-brand-muted dark:text-neutral-400">
            Confirm the time zone used for your
            recurring schedule and date-specific
            availability.
          </p>

          <Link
            className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-brand-deep-navy px-4 py-2.5 text-sm font-medium text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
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
          className="p-6 text-sm text-brand-muted dark:text-neutral-400"
        >
          Loading calendar...
        </div>
      }
    >
      <TeacherCalendarContent />
    </Suspense>
  );
}
