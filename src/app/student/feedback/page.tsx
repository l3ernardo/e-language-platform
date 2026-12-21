import { Suspense } from "react";
import Link from "next/link";
import { getStudentPublishedFeedback } from "@/lib/students/student-dashboard";

async function FeedbackHistory() {
  const feedback = await getStudentPublishedFeedback();

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight text-brand-deep-navy dark:text-neutral-100">
          My Feedback
        </h2>
        <p className="text-sm text-brand-muted dark:text-neutral-400">
          Explore your achievements and keep moving forward.
        </p>
      </header>

      {feedback.length === 0 ? (
        <p className="rounded-xl border border-dashed border-brand-border bg-brand-surface p-5 text-sm text-brand-muted dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300">
          Your teacher&apos;s published feedback will appear here.
        </p>
      ) : (
        <ul className="space-y-3">
          {feedback.map((item) => (
            <li
              key={item.lessonId}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
            >
              <div className="min-w-0 space-y-1">
                <h3 className="break-words font-semibold text-brand-deep-navy dark:text-neutral-100">
                  {item.title}
                </h3>
                <p className="text-sm text-brand-muted dark:text-neutral-400">
                  Class Feedback · Published{" "}
                  {new Intl.DateTimeFormat("en-GB", {
                    dateStyle: "medium",
                    timeZone: item.timeZone,
                  }).format(new Date(item.publishedAt))}
                </p>
              </div>
              <Link
                className="text-sm font-medium text-brand-deep-navy underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100"
                href={`/student/lessons/${item.lessonId}#teacher-feedback-heading`}
                aria-label={`Read feedback for ${item.title}`}
              >
                Read
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function StudentFeedbackPage() {
  return (
    <Suspense
      fallback={
        <p
          role="status"
          className="text-sm text-brand-muted dark:text-neutral-400"
        >
          Loading feedback...
        </p>
      }
    >
      <FeedbackHistory />
    </Suspense>
  );
}
