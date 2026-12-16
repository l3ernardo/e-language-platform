import { Suspense } from "react";
import Link from "next/link";
import { getStudentPublishedFeedback } from "@/lib/students/student-dashboard";

async function FeedbackHistory() {
  const feedback = await getStudentPublishedFeedback();
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight">My Feedback</h2>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">Explore your achievements and keep moving forward.</p>
      </header>
      {feedback.length === 0 ? <p>Your teacher&apos;s published feedback will appear here.</p> : (
        <ul className="space-y-3">
          {feedback.map(item => (
            <li key={item.lessonId} className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
              <div className="min-w-0 space-y-1">
                <h3 className="break-words font-semibold">{item.title}</h3>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">Class Feedback · Published {new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: item.timeZone }).format(new Date(item.publishedAt))}</p>
              </div>
              <Link className="text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2" href={`/student/lessons/${item.lessonId}#teacher-feedback-heading`} aria-label={`Read feedback for ${item.title}`}>Read</Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function StudentFeedbackPage() {
  return <Suspense fallback={<p role="status">Loading feedback...</p>}><FeedbackHistory /></Suspense>;
}
