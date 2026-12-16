import Link from "next/link";
import type { getStudentDashboard } from "@/lib/students/student-dashboard";
import { DashboardCard, DashboardLink } from "./dashboard-card";

type DashboardData = Awaited<ReturnType<typeof getStudentDashboard>>;

const mutedClass = "text-sm leading-6 text-neutral-600 dark:text-neutral-400";

function NextLiveClass({ nextClass }: { nextClass: DashboardData["classes"]["nextClass"] }) {
  return (
    <DashboardCard title="Your Next Live Class" featured className="@min-[48rem]:col-span-7">
      {nextClass ? (
        <>
          <span className="self-start rounded-full border border-neutral-400 px-3 py-1 text-xs font-medium dark:border-neutral-500">Confirmed</span>
          <div className="space-y-2">
            <p className="break-words [overflow-wrap:anywhere] text-xl font-semibold tracking-tight sm:text-2xl">{nextClass.title}</p>
            <p className={mutedClass}>
              <time dateTime={nextClass.startsAt}>{new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeStyle: "short", timeZone: nextClass.timeZone }).format(new Date(nextClass.startsAt))}</time>
              <span className="block break-words [overflow-wrap:anywhere] text-xs">({nextClass.timeZone})</span>
            </p>
          </div>
          <div className="mt-auto pt-2">
            <Link href={`/student/lessons/${nextClass.id}`} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-neutral-700 focus-visible:outline-2 focus-visible:outline-offset-4 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-neutral-300">View class <span aria-hidden="true">→</span></Link>
          </div>
        </>
      ) : (
        <>
          <p className="text-xl font-semibold">No upcoming confirmed classes</p>
          <p className={mutedClass}>Your next confirmed live class will appear here.</p>
          <div className="mt-auto"><DashboardLink href="/student/lessons">My Classes</DashboardLink></div>
        </>
      )}
    </DashboardCard>
  );
}

function LatestFeedback({ feedback }: { feedback: DashboardData["latestFeedback"] }) {
  return (
    <DashboardCard title="Your Latest Feedback" className="@min-[48rem]:col-span-5">
      {feedback ? (
        <div className="space-y-2">
          <p className="break-words [overflow-wrap:anywhere] text-lg font-semibold">{feedback.title}</p>
          <p className={mutedClass}>Class Feedback · Published <time dateTime={feedback.publishedAt}>{new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: feedback.timeZone }).format(new Date(feedback.publishedAt))}</time></p>
          <DashboardLink href={`/student/lessons/${feedback.lessonId}#teacher-feedback-heading`}>Read feedback</DashboardLink>
        </div>
      ) : <p className={mutedClass}>Your teacher&apos;s feedback will appear here after your class.</p>}
      <div className="mt-auto border-t border-neutral-200 pt-2 dark:border-neutral-700"><DashboardLink href="/student/feedback">My Feedback</DashboardLink></div>
    </DashboardCard>
  );
}

function CurrentFocus({ focus }: { focus: DashboardData["currentFocus"] }) {
  return (
    <section aria-labelledby="current-focus-heading" className="flex min-w-0 items-start gap-4 rounded-xl border border-neutral-200 bg-white p-5 sm:items-center sm:p-6 dark:border-neutral-800 dark:bg-neutral-900 @min-[48rem]:col-span-12">
      <div className="grid size-12 shrink-0 place-items-center rounded-lg bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>
      </div>
      <div className="min-w-0 space-y-1">
        <h3 id="current-focus-heading" className="text-sm font-semibold">Your Current Focus</h3>
        <p className={focus ? "whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-lg font-semibold" : mutedClass}>{focus ?? "Your learning focus will appear here once your teacher sets it."}</p>
        {focus && <p className={mutedClass}>Defined by your teacher</p>}
      </div>
    </section>
  );
}

function LearningProgress({ classes }: { classes: DashboardData["classes"] }) {
  return (
    <DashboardCard title="Your Learning Progress" className="@min-[48rem]:col-span-6">
      <dl className="grid grid-cols-1 gap-3 @min-[18rem]:grid-cols-2">
        {[{ label: "Classes completed", value: classes.completed }, { label: "Upcoming classes", value: classes.upcoming }].map(metric => (
          <div key={metric.label} className="flex min-w-0 flex-col gap-2 rounded-lg bg-neutral-100 p-3 sm:p-4 dark:bg-neutral-800">
            <dt className="break-words [overflow-wrap:anywhere] text-xs font-medium text-neutral-600 sm:text-sm dark:text-neutral-400">{metric.label}</dt>
            <dd className="break-words [overflow-wrap:anywhere] text-3xl font-semibold tabular-nums">{metric.value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-auto"><DashboardLink href="/student/lessons">My Classes</DashboardLink></div>
    </DashboardCard>
  );
}

function ContinueLearning() {
  return (
    <DashboardCard title="Continue Learning" className="@min-[48rem]:col-span-6">
      <p className={mutedClass}>Explore your assigned learning activities.</p>
      <div className="mt-auto"><DashboardLink href="/student/materials">My Learning</DashboardLink></div>
    </DashboardCard>
  );
}

export function StudentDashboardGrid({ data }: { data: DashboardData }) {
  return (
    <div className="@container min-w-0">
      <div className="grid min-w-0 grid-cols-1 items-stretch gap-4 sm:gap-6 @min-[48rem]:grid-cols-12">
        <NextLiveClass nextClass={data.classes.nextClass} />
        <LatestFeedback feedback={data.latestFeedback} />
        <CurrentFocus focus={data.currentFocus} />
        <LearningProgress classes={data.classes} />
        <ContinueLearning />
      </div>
    </div>
  );
}
