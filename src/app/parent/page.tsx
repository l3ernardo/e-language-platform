import Link from "next/link";
import { requireParentWorkspaceAccess } from "@/lib/guardians/parent-workspace";
import { getParentLearners, selectParentLearner } from "./parent-data";
import { ParentLearnerSelector } from "./parent-learner-selector";

type PageProps = { searchParams: Promise<{ student?: string }> };

const panel = "rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900";
const muted = "text-sm leading-6 text-brand-muted dark:text-neutral-400";
const action = "inline-flex min-h-10 items-center text-sm font-semibold text-brand-deep-navy underline underline-offset-4 hover:text-brand-violet focus-visible:outline-2 focus-visible:outline-brand-violet dark:text-violet-300";
const statusLabels = { ACTIVE: "Active", INACTIVE: "Inactive", ARCHIVED: "Archived" } as const;

export default async function ParentOverviewPage({ searchParams }: PageProps) {
  const parent = await requireParentWorkspaceAccess();
  const params = await searchParams;
  const learners = await getParentLearners(parent.id);
  const student = selectParentLearner(learners, params.student);

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight text-brand-deep-navy dark:text-white">Welcome, {parent.name}</h1>
        <p className={muted}>Stay connected to your learner&apos;s learning journey.</p>
      </header>
      {!student ? <p className={panel}>No student profiles are currently linked to your account. Please contact your teacher to request access.</p> : (
        <>
          <ParentLearnerSelector learners={learners} student={student} action="/parent" />
          <div className="grid gap-4 sm:grid-cols-2">
            <section className={panel}>
              <h2 className="text-sm font-medium text-brand-muted dark:text-neutral-400">Published class feedback</h2>
              <p className="mt-2 text-3xl font-semibold tabular-nums">{student.feedback.length}</p>
              <Link className={action} href={"/parent/feedback?student=" + encodeURIComponent(student.id)}>View feedback</Link>
            </section>
            <section className={panel}>
              <h2 className="text-sm font-medium text-brand-muted dark:text-neutral-400">Learning profile</h2>
              <p className="mt-2 text-lg font-semibold">{statusLabels[student.status]}</p>
              <p className={muted}>{student.learningGoals || "No learning goals have been shared yet."}</p>
              <Link className={action} href={"/parent/progress?student=" + encodeURIComponent(student.id)}>View progress</Link>
            </section>
          </div>
          <section className="rounded-xl border border-brand-violet/20 bg-brand-violet/10 p-5 dark:bg-brand-violet/20">
            <h2 className="font-semibold text-brand-deep-navy dark:text-white">Current Focus / Learning GPS</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{student.currentFocus || "Your teacher will share the current learning focus here."}</p>
          </section>
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Latest Feedback &amp; Reports</h2>
            <div className="grid gap-4 lg:grid-cols-2">
              <article className={panel}>
                <h3 className="font-semibold">Latest Class Feedback</h3>
                {student.feedback[0] ? (
                  <>
                    <p className="mt-2 text-sm font-medium">{student.feedback[0].lessonTitle}</p>
                    <p className={muted}>{student.feedback[0].lessonDate.toLocaleDateString()}</p>
                    <dl className="mt-3 space-y-3">
                      {([["strengths","Strengths"],["areasForImprovement","Areas for improvement"],["pronunciationNotes","Pronunciation"],["observations","Teacher observations"],["nextSteps","Next steps"]] as const).map(([field,label]) => {
                        const value = student.feedback[0][field];
                        return value ? <div key={field}><dt className="text-xs font-semibold text-brand-muted dark:text-neutral-400">{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-sm leading-6">{value}</dd></div> : null;
                      })}
                    </dl>
                  </>
                ) : <p className={"mt-2 " + muted}>No published class feedback yet.</p>}
                <Link className={action} href={"/parent/feedback?student=" + encodeURIComponent(student.id) + "&all=1"}>View all feedback</Link>
              </article>
              <article className={panel}>
                <h3 className="font-semibold">Learning reports</h3>
                <p className={"mt-2 " + muted}>No published learning reports are available yet.</p>
                <Link className={action} href={"/parent/feedback?student=" + encodeURIComponent(student.id)}>View reports</Link>
              </article>
            </div>
          </section>
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Learning at Home</h2>
            <div className={panel + " flex flex-wrap items-center justify-between gap-3"}>
              <div><h3 className="font-medium">Small moments, meaningful learning</h3><p className={muted}>Optional ways to support learning between classes.</p></div>
              <Link className={action} href={"/parent/learning-at-home?student=" + encodeURIComponent(student.id)}>View suggestions</Link>
            </div>
          </section>
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Upcoming</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <article className={panel}>
                <h3 className="font-semibold">Next live class</h3>
                {student.upcomingClass ? <><p className="mt-2 text-sm font-medium">{student.upcomingClass.title}</p><p className={muted}>{student.upcomingClass.startsAt.toLocaleString()} · Confirmed</p></> : <p className={"mt-2 " + muted}>No confirmed upcoming class.</p>}
                <Link className={action} href={"/parent/attendance?student=" + encodeURIComponent(student.id)}>View classes</Link>
              </article>
              <article className={panel}>
                <h3 className="font-semibold">Family meetings</h3>
                <p className={"mt-2 " + muted}>Meeting scheduling is not available yet.</p>
                <Link className={action} href={"/parent/meetings?student=" + encodeURIComponent(student.id)}>View meetings</Link>
              </article>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
