import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { getStudentDashboard } from "@/lib/students/student-dashboard";

function DashboardCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="min-w-0 space-y-3 rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
      <h3 className="text-base font-semibold">{title}</h3>
      {children}
    </section>
  );
}

const linkClass = "inline-block text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2";

async function StudentOverview() {
  const { greeting, currentFocus, classes, latestFeedback } = await getStudentDashboard();
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{greeting}</h2>
        <p className="text-neutral-600 dark:text-neutral-400">Every conversation takes you a little further.</p>
      </header>
      <section aria-labelledby="current-focus-heading" className="space-y-3 rounded-lg border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
        <h3 id="current-focus-heading" className="text-sm font-semibold">Your Current Focus</h3>
        <p className="break-words whitespace-pre-wrap text-xl font-semibold">{currentFocus ?? "Your teacher hasn't defined your current focus yet."}</p>
        {currentFocus && <p className="text-sm text-neutral-600 dark:text-neutral-400">Defined by your teacher</p>}
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        <DashboardCard title="Your Latest Feedback">
          {latestFeedback ? <>
            <p className="break-words font-medium">{latestFeedback.title}</p>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">Published {new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: latestFeedback.timeZone }).format(new Date(latestFeedback.publishedAt))}</p>
            <Link className={linkClass} href={`/student/lessons/${latestFeedback.lessonId}#teacher-feedback-heading`}>Read feedback</Link>
          </> : <p className="text-sm text-neutral-600 dark:text-neutral-400">Your teacher&apos;s published feedback will appear here.</p>}
          <div><Link className={linkClass} href="/student/feedback">My Feedback</Link></div>
        </DashboardCard>
        <DashboardCard title="Your Learning Progress">
          <dl className="grid grid-cols-2 gap-4">
            <div><dt className="text-sm text-neutral-600 dark:text-neutral-400">Classes completed</dt><dd className="text-3xl font-semibold tabular-nums">{classes.completed}</dd></div>
            <div><dt className="text-sm text-neutral-600 dark:text-neutral-400">Upcoming classes</dt><dd className="text-3xl font-semibold tabular-nums">{classes.upcoming}</dd></div>
          </dl>
          <Link className={linkClass} href="/student/lessons">My Classes</Link>
        </DashboardCard>
        <DashboardCard title="Your Next Live Class">
          {classes.nextClass ? <>
            <p className="break-words font-medium">{classes.nextClass.title}</p>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">{new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeStyle: "short", timeZone: classes.nextClass.timeZone }).format(new Date(classes.nextClass.startsAt))} ({classes.nextClass.timeZone})</p>
            <Link className={linkClass} href={`/student/lessons/${classes.nextClass.id}`}>View class</Link>
          </> : <p className="text-sm text-neutral-600 dark:text-neutral-400">You have no upcoming confirmed classes.</p>}
        </DashboardCard>
        <DashboardCard title="Continue Learning">
          <p className="text-sm text-neutral-600 dark:text-neutral-400">Explore your assigned learning activities.</p>
          <Link className={linkClass} href="/student/materials">My Learning</Link>
        </DashboardCard>
      </div>
    </div>
  );
}

export default function StudentOverviewPage() {
  return <Suspense fallback={<p role="status">Loading overview...</p>}><StudentOverview /></Suspense>;
}
