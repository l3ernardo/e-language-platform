import Link from "next/link";

import { requireParentWorkspaceAccess } from "@/lib/guardians/parent-workspace";
import { getParentLearners, selectParentLearner } from "../parent-data";
import { ParentLearnerSelector, ParentSectionLinks } from "../parent-learner-selector";

type PageProps = { searchParams: Promise<{ student?: string; all?: string }> };

const fields = [
  ["strengths", "Strengths"],
  ["areasForImprovement", "Areas for improvement"],
  ["pronunciationNotes", "Pronunciation"],
  ["observations", "Teacher observations"],
  ["nextSteps", "Next steps"],
] as const;

export default async function ParentFeedbackPage({ searchParams }: PageProps) {
  const parent = await requireParentWorkspaceAccess();
  const params = await searchParams;
  const learners = await getParentLearners(parent.id);
  const student = selectParentLearner(learners, params.student);

  if (!student) return <p className="rounded-xl border border-brand-border bg-white p-5 text-sm text-brand-muted dark:border-neutral-800 dark:bg-neutral-900">No student profiles are currently linked to your account.</p>;

  const expanded = params.all === "1";
  const visible = expanded ? student.feedback : student.feedback.slice(0, 4);
  const studentQuery = "student=" + encodeURIComponent(student.id);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-muted dark:text-neutral-400">Family Portal</p>
        <h2 className="text-2xl font-semibold text-brand-deep-navy dark:text-neutral-100">Feedback & Reports</h2>
        <p className="text-sm text-brand-muted dark:text-neutral-400">Published feedback shared by {student.name}&apos;s teacher.</p>
      </header>
      <ParentLearnerSelector learners={learners} selectedStudentId={student.id} action="/parent/feedback" />
      <ParentSectionLinks selectedStudentId={student.id} current="/parent/feedback" />

      <section className="space-y-4">
        {visible.length === 0 ? <p className="rounded-xl border border-brand-border bg-white p-5 text-sm text-brand-muted dark:border-neutral-800 dark:bg-neutral-900">No published class feedback is available yet.</p> : visible.map((item) => (
          <article key={item.id} className="space-y-4 rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
            <header className="space-y-1 border-b border-brand-border pb-3 dark:border-neutral-800">
              <h3 className="font-semibold text-brand-deep-navy dark:text-neutral-100">{item.lessonTitle}</h3>
              <p className="text-sm text-brand-muted dark:text-neutral-400">{item.lessonDate.toLocaleDateString()}</p>
            </header>
            <dl className="space-y-4">
              {fields.map(([key, label]) => {
                const value = item[key];
                return value ? <div key={key} className="space-y-1"><dt className="text-sm font-medium text-brand-muted dark:text-neutral-300">{label}</dt><dd className="whitespace-pre-wrap text-sm leading-6 text-brand-text dark:text-neutral-100">{value}</dd></div> : null;
              })}
            </dl>
          </article>
        ))}
      </section>

      {student.feedback.length > 4 ? <div className="flex justify-center">
        {expanded ? <Link href={"/parent/feedback?" + studentQuery} className="rounded-md border border-brand-border px-4 py-2 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800">Show less</Link> : <Link href={"/parent/feedback?" + studentQuery + "&all=1"} className="rounded-md border border-brand-border px-4 py-2 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800">View more</Link>}
      </div> : null}

      <section className="space-y-3 border-t border-brand-border pt-5 dark:border-neutral-800">
        <h3 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">Learning documents</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {["Learning Snapshot", "Progress Review", "Learning Report", "Learning Year in Review"].map((name) => <article key={name} className="rounded-lg border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"><h4 className="text-sm font-semibold text-brand-deep-navy dark:text-neutral-100">{name}</h4><p className="mt-1 text-xs text-brand-muted dark:text-neutral-400">No published document is available in the current academic records.</p></article>)}
        </div>
      </section>
    </div>
  );
}
