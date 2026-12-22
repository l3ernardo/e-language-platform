import { Suspense } from "react";
import { getStudentFeedbackPageData } from "@/lib/students/student-dashboard";
import { StudentEmpty, StudentIcon, StudentLink, StudentPage, StudentSection, StudentStatus, studentCard, studentFocus, studentFocusText, studentMuted } from "../components/student-page-ui";

type FeedbackItem = Awaited<ReturnType<typeof getStudentFeedbackPageData>>["feedback"][number];

function feedbackDate(value: string, timeZone: string) {
  const date = new Date(value);
  try {
    return new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(date);
  }
}

function FeedbackCard({ feedback, featured = false }: { feedback: FeedbackItem; featured?: boolean }) {
  const details = `/student/lessons/${feedback.lessonId}#teacher-feedback-heading`;
  return (
    <article className={studentCard + (featured ? " space-y-4" : " flex flex-wrap items-center justify-between gap-3")}>
      <div className={featured ? "flex flex-wrap items-start justify-between gap-3" : "flex min-w-0 flex-1 flex-wrap items-center justify-between gap-3"}>
        <div className="min-w-0 flex-1 space-y-1">
          <h4 className="break-words [overflow-wrap:anywhere] text-lg font-bold">{feedback.title}</h4>
          <p className="text-xs text-brand-muted dark:text-neutral-400"><time dateTime={feedback.lessonDate}>{feedbackDate(feedback.lessonDate, feedback.timeZone)}</time> · Class Feedback</p>
          <p className="text-xs text-brand-muted dark:text-neutral-400">Published <time dateTime={feedback.publishedAt}>{feedbackDate(feedback.publishedAt, feedback.timeZone)}</time></p>
        </div>
        <StudentStatus tone="green">Published</StudentStatus>
      </div>
      {featured && (
        <>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div className="min-w-0 rounded-lg bg-[#e3f4e9] p-4 text-[#215d43] dark:bg-emerald-950 dark:text-emerald-200">
              <dt className="text-sm font-bold">Strengths</dt>
              <dd className="mt-1 whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm leading-6">{feedback.strengths || "Not included in this feedback."}</dd>
            </div>
            <div className="min-w-0 rounded-lg bg-[#fbf0d8] p-4 text-[#79510e] dark:bg-amber-950 dark:text-amber-200">
              <dt className="text-sm font-bold">Areas for Improvement</dt>
              <dd className="mt-1 whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm leading-6">{feedback.areasForImprovement || "Not included in this feedback."}</dd>
            </div>
          </dl>
          {feedback.nextSteps && <div className="rounded-lg bg-[#f5f4fa] p-4 dark:bg-neutral-800"><h5 className="text-sm font-bold">Next steps</h5><p className={studentMuted + " mt-1 whitespace-pre-wrap break-words [overflow-wrap:anywhere]"}>{feedback.nextSteps}</p></div>}
        </>
      )}
      <StudentLink href={details} label={`Read full feedback for ${feedback.title}`}>{featured ? "Read full feedback" : "Read feedback"}</StudentLink>
    </article>
  );
}

async function FeedbackHistory() {
  const { feedback, currentFocus } = await getStudentFeedbackPageData();
  const latest = feedback[0];
  return (
    <StudentPage title="My Feedback" description="Explore your achievements and keep moving forward." icon="feedback">
      <section className={studentFocus + " space-y-2"} aria-labelledby="feedback-focus-heading">
        <h3 id="feedback-focus-heading" className={"flex items-center gap-2 text-sm font-bold " + studentFocusText}><StudentIcon name="focus" className="size-5 text-current" /> Your Current Focus · Learning GPS</h3>
        {currentFocus ? <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-lg font-bold text-brand-deep-navy dark:text-neutral-100">{currentFocus}</p> : <p className={studentMuted}>Your learning focus will appear here once your teacher sets it.</p>}
        {currentFocus && <p className="text-xs text-brand-muted dark:text-neutral-400">Defined by your teacher</p>}
      </section>
      {latest ? (
        <>
          <StudentSection title="Latest Class Feedback">
            <FeedbackCard feedback={latest} featured />
          </StudentSection>
          <StudentSection title="Previous feedback">
            {feedback.length > 1 ? <ul className="grid gap-3">{feedback.slice(1).map(item => <li key={item.lessonId}><FeedbackCard feedback={item} /></li>)}</ul> : <StudentEmpty title="No previous feedback yet" description="New published class feedback will appear here as your learning continues." />}
          </StudentSection>
        </>
      ) : <StudentEmpty title="No published feedback yet" description="Your teacher’s published class feedback will appear here." />}
    </StudentPage>
  );
}

export default function StudentFeedbackPage() {
  return <Suspense fallback={<p role="status" aria-busy="true" className="text-sm text-brand-muted dark:text-neutral-400">Loading feedback...</p>}><FeedbackHistory /></Suspense>;
}
