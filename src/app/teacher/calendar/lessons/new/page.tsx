
import Link from "next/link";
import { Suspense } from "react";

import { LessonForm } from "@/app/teacher/calendar/lessons/lesson-form";
import { getSchedulingSettings } from "@/lib/scheduling/availability-service";
import { getEligibleLessonStudents } from "@/lib/booking/lesson-queries";

async function NewLessonContent() {
  const [settings, students] = await Promise.all([getSchedulingSettings(), getEligibleLessonStudents()]);

  return (
    <div className="@container min-w-0 max-w-4xl space-y-5">
      <header className="space-y-2">
        <Link
          href="/teacher/calendar"
          className="text-sm font-medium text-brand-deep-navy hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100"
        >
          ← Back to calendar
        </Link>

        <h1 className="text-3xl font-bold tracking-tight text-brand-deep-navy dark:text-neutral-100">
          Book live class
        </h1>

        <p className="text-sm text-brand-muted dark:text-neutral-400">
          Create an individual or group lesson.
          Draft lessons do not reserve availability.
        </p>
      </header>

      {settings.timeZone ? (
        <LessonForm timeZone={settings.timeZone} students={students} />
      ) : (
        <section className="space-y-4 rounded-xl border border-brand-border bg-white p-4 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900">
          <h3 className="font-semibold text-brand-deep-navy dark:text-neutral-100">
            Time zone required
          </h3>

          <p className="text-sm text-brand-muted dark:text-neutral-400">
            Configure your teaching time zone before
            creating a lesson.
          </p>

          <Link
            href="/teacher/calendar/availability"
            className="inline-flex min-h-11 items-center rounded-lg bg-brand-deep-navy px-4 py-2 text-sm font-medium text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
          >
            Configure availability
          </Link>
        </section>
      )}
    </div>
  );
}

export default function NewLessonPage() {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          className="p-6 text-sm text-brand-muted dark:text-neutral-400"
        >
          Loading lesson form...
        </div>
      }
    >
      <NewLessonContent />
    </Suspense>
  );
}
