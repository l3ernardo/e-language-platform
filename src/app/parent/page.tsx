import Link from "next/link";

import { requireParentWorkspaceAccess } from "@/lib/guardians/parent-workspace";
import { getParentLearners, selectParentLearner } from "./parent-data";
import { ParentLearnerSelector, ParentSectionLinks } from "./parent-learner-selector";

type PageProps = { searchParams: Promise<{ student?: string }> };

const feedbackFields = [
  ["observations", "Teacher observations"],
  ["strengths", "Strengths"],
  ["areasForImprovement", "Areas for improvement"],
  ["pronunciationNotes", "Pronunciation notes"],
  ["nextSteps", "Next steps"],
] as const;

const statusLabels = { ACTIVE: "Active", INACTIVE: "Inactive", ARCHIVED: "Archived" } as const;

function ProfileField({ label, value }: { label: string; value: string | null }) {
  if (!value?.trim()) return null;
  return (
    <div>
      <dt className="text-xs text-brand-muted dark:text-neutral-400">{label}</dt>
      <dd className="mt-1 whitespace-pre-wrap text-sm font-medium text-brand-deep-navy dark:text-neutral-100">{value}</dd>
    </div>
  );
}

export default async function ParentOverviewPage({ searchParams }: PageProps) {
  const parent = await requireParentWorkspaceAccess();
  const params = await searchParams;
  const learners = await getParentLearners(parent.id);
  const student = selectParentLearner(learners, params.student);

  return (
    <div className="space-y-7">
      <section className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-muted dark:text-neutral-400">Family Portal · Follow & Support</p>
        <h2 className="text-2xl font-semibold tracking-tight text-brand-deep-navy dark:text-neutral-100">Welcome, {parent.name}</h2>
        <p className="max-w-3xl leading-7 text-brand-muted dark:text-neutral-300">Follow your learner&apos;s progress and the learning information their teacher has shared with you.</p>
      </section>

      {learners.length === 0 ? (
        <p className="rounded-xl border border-brand-border bg-white p-5 text-brand-muted dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">No student profiles are currently linked to your account. Please contact your teacher to request access.</p>
      ) : student ? (
        <>
          <ParentLearnerSelector learners={learners} selectedStudentId={student.id} action="/parent" />
          <ParentSectionLinks selectedStudentId={student.id} current="/parent" />

          <section className="rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-xl font-semibold text-brand-deep-navy dark:text-neutral-100">{student.name}</h3>
                <p className="mt-1 text-sm text-brand-muted dark:text-neutral-400">{student.learningLanguage || "Learning language not set"}{student.proficiencyLevel ? " · " + student.proficiencyLevel : ""}</p>
              </div>
              <span className="rounded-full border border-brand-border bg-brand-surface px-3 py-1 text-xs font-medium text-brand-deep-navy dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100">{statusLabels[student.status]}</span>
            </div>
            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <ProfileField label="Teacher" value={student.teacherName ?? null} />
              <ProfileField label="Learning goals" value={student.learningGoals} />
              <ProfileField label="Current focus" value={student.currentFocus ?? null} />
            </dl>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <article className="rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
              <h3 className="font-semibold text-brand-deep-navy dark:text-neutral-100">Upcoming live class</h3>
              {student.upcomingClass ? <><p className="mt-3 text-sm font-medium text-brand-text dark:text-neutral-100">{student.upcomingClass.title}</p><p className="mt-1 text-sm text-brand-muted dark:text-neutral-400">{student.upcomingClass.startsAt.toLocaleString()}</p></> : <p className="mt-3 text-sm text-brand-muted dark:text-neutral-400">No confirmed upcoming class is scheduled.</p>}
            </article>
            <article className="rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
              <h3 className="font-semibold text-brand-deep-navy dark:text-neutral-100">Published class feedback</h3>
              <p className="mt-3 text-2xl font-semibold tabular-nums text-brand-deep-navy dark:text-neutral-100">{student.feedback.length}</p>
              <p className="mt-1 text-sm text-brand-muted dark:text-neutral-400">Teacher-reviewed feedback records available to you.</p>
              <Link href={"/parent/feedback?student=" + encodeURIComponent(student.id)} className="mt-3 inline-flex text-sm font-semibold text-brand-deep-navy underline underline-offset-4 dark:text-neutral-100">View feedback</Link>
            </article>
          </section>

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">Latest class feedback</h3>
              <Link href={"/parent/feedback?student=" + encodeURIComponent(student.id)} className="text-sm font-semibold text-brand-deep-navy underline underline-offset-4 dark:text-neutral-100">View all</Link>
            </div>
            {student.feedback[0] ? (
              <article className="space-y-4 rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
                <header className="space-y-1 border-b border-brand-border pb-3 dark:border-neutral-800">
                  <h4 className="font-semibold text-brand-deep-navy dark:text-neutral-100">{student.feedback[0].lessonTitle}</h4>
                  <p className="text-sm text-brand-muted dark:text-neutral-400">{student.feedback[0].lessonDate.toLocaleDateString()}</p>
                </header>
                <dl className="space-y-4">
                  {feedbackFields.map(([field, label]) => {
                    const value = student.feedback[0][field];
                    return value ? <div key={field} className="space-y-1"><dt className="text-sm font-medium text-brand-muted dark:text-neutral-300">{label}</dt><dd className="whitespace-pre-wrap text-sm leading-6 text-brand-text dark:text-neutral-100">{value}</dd></div> : null;
                  })}
                </dl>
              </article>
            ) : <p className="rounded-lg border border-brand-border bg-brand-surface p-4 text-sm text-brand-muted dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-300">No published class feedback is available yet.</p>}
          </section>
        </>
      ) : null}
      <p className="border-t border-brand-border pt-5 text-xs text-brand-muted dark:border-neutral-800 dark:text-neutral-400">Only information shared through an active guardian relationship is displayed. Private teacher notes, unpublished feedback and internal records are not available in this portal.</p>
    </div>
  );
}
