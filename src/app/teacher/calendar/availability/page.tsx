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
    <div className="space-y-8">
      <header className="space-y-3">
        <Link
          className="inline-flex min-h-10 items-center rounded-md border border-neutral-300 px-3 text-sm font-medium hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:border-neutral-700 dark:hover:bg-neutral-800 dark:focus-visible:outline-neutral-100"
          href="/teacher/calendar"
        >
          Back to Calendar
        </Link>
        <h2 className="text-2xl font-semibold tracking-tight">
          Manage teaching availability
        </h2>
        <p className="max-w-3xl text-sm leading-6 text-neutral-700 dark:text-neutral-300">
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
        <div role="status" className="p-6 text-sm text-neutral-500">
          Loading availability...
        </div>
      }
    >
      <TeacherAvailabilityContent />
    </Suspense>
  );
}
