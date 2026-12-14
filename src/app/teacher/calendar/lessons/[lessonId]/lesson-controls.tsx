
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
    <section className="space-y-4 rounded-lg border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="space-y-2">
        <h3 className="text-lg font-semibold">
          Publish lesson
        </h3>

        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Publishing reserves this lesson time.
          Availability and scheduling conflicts will
          be checked before publication.
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
        >
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={handlePublish}
        disabled={pending}
        className="rounded-md bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
      >
        {pending ? "Publishing..." : "Publish lesson"}
      </button>
    </section>
  );
}
