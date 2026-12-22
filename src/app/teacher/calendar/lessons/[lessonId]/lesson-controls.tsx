
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { publishTeacherLesson } from "@/app/teacher/calendar/lesson-actions";

type LessonControlsProps = {
  lessonId: string;
  revision: number;
  status: "DRAFT" | "PUBLISHED" | "CANCELLED" | "COMPLETED";
};

export function LessonControls({
  lessonId,
  revision,
  status,
}: LessonControlsProps) {
  const router = useRouter();

  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePublish() {
    if (pending) {
      return;
    }

    setPending(true);
    setError(null);

    try {
      const result = await publishTeacherLesson({
        lessonId,
        revision,
      });

      if (!result.success) {
        setError(result.message);
        return;
      }

      router.refresh();
    } catch {
      setError(
        "Unable to publish the lesson. Please try again.",
      );
    } finally {
      setPending(false);
    }
  }

  if (status !== "DRAFT") {
    return null;
  }

  return (
    <section className="space-y-4 rounded-xl border border-brand-border bg-white p-4 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="space-y-2">
        <h3 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
          Publish lesson
        </h3>

        <p className="text-sm text-brand-muted dark:text-neutral-400">
          Publishing reserves this lesson time.
          Availability and scheduling conflicts will
          be checked before publication.
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
        >
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={handlePublish}
        disabled={pending}
        className="min-h-11 rounded-lg bg-brand-deep-navy px-5 py-2.5 text-sm font-medium text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:opacity-50"
      >
        {pending ? "Publishing..." : "Publish lesson"}
      </button>
    </section>
  );
}
