import Link from "next/link";
import type { getStudentDashboard } from "@/lib/students/student-dashboard";
import { DashboardCard, DashboardLink } from "./dashboard-card";

type DashboardData = Awaited<ReturnType<typeof getStudentDashboard>>;

const mutedClass = "text-sm leading-6 text-brand-muted dark:text-neutral-400";
const featuredMutedClass = "text-sm leading-6 text-white/80";

function NextLiveClass({ nextClass }: { nextClass: DashboardData["classes"]["nextClass"] }) {
  return (
    <DashboardCard title="Your Next Live Class" featured className="@min-[48rem]:col-span-7">
      {nextClass ? (
        <>
          <span className="self-start rounded-full border border-white/40 px-3 py-1 text-xs font-medium text-white">Confirmed</span>
          <div className="space-y-2">
            <p className="break-words [overflow-wrap:anywhere] text-xl font-semibold tracking-tight text-white sm:text-2xl">{nextClass.title}</p>
            <p className={featuredMutedClass}>
              <time dateTime={nextClass.startsAt}>{new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeStyle: "short", timeZone: nextClass.timeZone }).format(new Date(nextClass.startsAt))}</time>
              <span className="block break-words [overflow-wrap:anywhere] text-xs text-white/70">({nextClass.timeZone})</span>
            </p>
          </div>
          <div className="mt-auto pt-2">
            <Link href={`/student/lessons/${nextClass.id}`} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-violet">View class <span aria-hidden="true">→</span></Link>
          </div>
        </>
      ) : (
        <>
          <p className="text-xl font-semibold text-white">No upcoming confirmed classes</p>
          <p className={featuredMutedClass}>Your next confirmed live class will appear here.</p>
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
      <div className="mt-auto border-t border-brand-border pt-2 dark:border-neutral-700"><DashboardLink href="/student/feedback">My Feedback</DashboardLink></div>
    </DashboardCard>
  );
}

function CurrentFocus({ focus }: { focus: DashboardData["currentFocus"] }) {
  return (
    <section aria-labelledby="current-focus-heading" className="flex min-w-0 items-start gap-4 rounded-xl border border-brand-border bg-white p-5 text-brand-text sm:items-center sm:p-6 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 @min-[48rem]:col-span-12">
      <div className="grid size-12 shrink-0 place-items-center rounded-lg bg-brand-surface text-brand-violet dark:bg-neutral-800">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>
      </div>
      <div className="min-w-0 space-y-1">
        <h3 id="current-focus-heading" className="text-sm font-semibold text-brand-deep-navy dark:text-neutral-100">Your Current Focus</h3>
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
          <div key={metric.label} className="flex min-w-0 flex-col gap-2 rounded-lg bg-brand-surface p-3 sm:p-4 dark:bg-neutral-800">
            <dt className="break-words [overflow-wrap:anywhere] text-xs font-medium text-brand-muted sm:text-sm dark:text-neutral-400">{metric.label}</dt>
            <dd className="break-words [overflow-wrap:anywhere] text-3xl font-semibold tabular-nums text-brand-deep-navy dark:text-neutral-100">{metric.value}</dd>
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
