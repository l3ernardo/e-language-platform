
import Link from "next/link";
import { buttonStyles } from "@/app/components/ui/primitives";
import { Suspense } from "react";

import { LessonForm } from "@/app/teacher/calendar/lessons/lesson-form";
import { getSchedulingSettings } from "@/lib/scheduling/availability-service";

async function NewLessonContent() {
  const settings = await getSchedulingSettings();

  return (
    <div className="max-w-3xl space-y-6">
      <header className="space-y-2 rounded-xl bg-brand-charcoal p-6 text-white">
        <Link
          href="/teacher/calendar"
          className="text-sm text-brand-accent hover:underline"
        >
          Back to calendar
        </Link>

        <h2 className="text-2xl font-semibold tracking-tight">
          New lesson
        </h2>

        <p className="text-sm text-neutral-300">
          Create an individual or group lesson.
          Draft lessons do not reserve availability.
        </p>
      </header>

      {settings.timeZone ? (
        <LessonForm timeZone={settings.timeZone} />
      ) : (
        <section className="space-y-4 rounded-xl border border-workspace-border bg-workspace-surface p-6 dark:border-neutral-800 dark:bg-neutral-900">
          <h3 className="font-semibold">
            Time zone required
          </h3>

          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Configure your teaching time zone before
            creating a lesson.
          </p>

          <Link
            href="/teacher/calendar/availability"
            className={buttonStyles.primary}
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
