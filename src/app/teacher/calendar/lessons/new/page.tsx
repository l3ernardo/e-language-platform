
import Link from "next/link";
import { Suspense } from "react";

import { LessonForm } from "@/app/teacher/calendar/lessons/lesson-form";
import { getSchedulingSettings } from "@/lib/scheduling/availability-service";
import { getEligibleLessonStudents } from "@/lib/booking/lesson-queries";

async function NewLessonContent() {
  const [settings, students] = await Promise.all([getSchedulingSettings(), getEligibleLessonStudents()]);

  return (
    <div className="max-w-3xl space-y-6">
      <header className="space-y-2">
        <Link
          href="/teacher/calendar"
          className="text-sm text-neutral-600 hover:underline dark:text-neutral-400"
        >
          Back to calendar
        </Link>

        <h2 className="text-2xl font-semibold tracking-tight">
          New lesson
        </h2>

        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Create an individual or group lesson.
          Draft lessons do not reserve availability.
        </p>
      </header>

      {settings.timeZone ? (
        <LessonForm timeZone={settings.timeZone} students={students} />
      ) : (
        <section className="space-y-4 rounded-lg border border-neutral-200 p-6 dark:border-neutral-800">
          <h3 className="font-semibold">
            Time zone required
          </h3>

          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Configure your teaching time zone before
            creating a lesson.
          </p>

          <Link
            href="/teacher/calendar/availability"
            className="inline-flex rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white dark:bg-white dark:text-neutral-900"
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
          className="p-6 text-sm text-neutral-500"
        >
          Loading lesson form...
        </div>
      }
    >
      <NewLessonContent />
    </Suspense>
  );
}
