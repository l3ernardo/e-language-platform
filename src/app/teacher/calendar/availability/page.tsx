import Link from "next/link";
import { AvailabilityEditor } from "@/app/teacher/calendar/availability-editor";
import {
  getSchedulingSettings,
  getSchedulingTimeZoneOptions,
} from "@/lib/scheduling/availability-service";

import { Suspense } from "react";

async function TeacherAvailabilityContent() {
  
  const settings = await getSchedulingSettings();
  const timeZoneOptions = getSchedulingTimeZoneOptions();

  return (
    <div className="@container min-w-0 space-y-5">
      <header className="space-y-3">
        <Link
          className="inline-flex min-h-11 items-center text-sm font-medium text-brand-deep-navy hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
          href="/teacher/calendar"
        >
          ← Back to calendar
        </Link>
        <h1 className="text-3xl font-bold tracking-tight text-brand-deep-navy dark:text-neutral-100">
          Teaching availability
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-brand-muted dark:text-neutral-300">
          Set your recurring weekly hours and dates that replace them. These
          settings describe availability, not confirmed or bookable lessons.
        </p>
      </header>
      <AvailabilityEditor
        settings={settings}
        timeZoneOptions={timeZoneOptions}
      />
    </div>
  );
}

export default function TeacherAvailabilityPage() {
  return (
    <Suspense
      fallback={
        <div role="status" className="p-6 text-sm text-brand-muted dark:text-neutral-400">
          Loading availability...
        </div>
      }
    >
      <TeacherAvailabilityContent />
    </Suspense>
  );
}
