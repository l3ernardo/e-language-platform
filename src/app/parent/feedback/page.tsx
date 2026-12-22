import Link from "next/link";

import { requireParentWorkspaceAccess } from "@/lib/guardians/parent-workspace";
import { getParentLearners, selectParentLearner } from "../parent-data";
import { ParentLearnerSelector } from "../parent-learner-selector";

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
        <h1 className="text-3xl font-semibold text-brand-deep-navy dark:text-neutral-100">Feedback & Reports</h1>
        <p className="text-sm text-brand-muted dark:text-neutral-400">Published feedback shared by {student.name}&apos;s teacher.</p>
      </header>
      <ParentLearnerSelector learners={learners} student={student} action="/parent/feedback" />

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Latest Learning Snapshot</h2>
        <div className="rounded-xl border border-brand-violet/20 bg-brand-violet/10 p-5 dark:bg-brand-violet/20">
          <p className="text-sm">No published Learning Snapshot is available yet.</p>
        </div>
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Class Feedback</h2>
        {visible.length === 0 ? <p className="rounded-xl border border-brand-border bg-white p-5 text-sm text-brand-muted dark:border-neutral-800 dark:bg-neutral-900">No published class feedback is available yet.</p> : visible.map((item) => (
          <details key={item.id} className="group rounded-xl border border-brand-border bg-white dark:border-neutral-800 dark:bg-neutral-900">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl p-4 focus-visible:outline-2 focus-visible:outline-brand-violet [&::-webkit-details-marker]:hidden"><span>
              <span className="block font-semibold text-brand-deep-navy dark:text-neutral-100">{item.lessonTitle}</span>
              <span className="block text-sm text-brand-muted dark:text-neutral-400">{item.lessonDate.toLocaleDateString()}</span>
            </span><span className="shrink-0 text-xs font-semibold text-brand-deep-navy dark:text-violet-300"><span className="group-open:hidden">View feedback +</span><span className="hidden group-open:inline">Close −</span></span></summary>
            <dl className="space-y-4 border-t border-brand-border p-5 dark:border-neutral-800">
              {fields.map(([key, label]) => {
                const value = item[key];
                return value ? <div key={key} className="space-y-1"><dt className="text-sm font-medium text-brand-muted dark:text-neutral-300">{label}</dt><dd className="whitespace-pre-wrap text-sm leading-6 text-brand-text dark:text-neutral-100">{value}</dd></div> : null;
              })}
            </dl>
          </details>
        ))}
      </section>

      {student.feedback.length > 4 ? <div className="flex justify-center">
        {expanded ? <Link href={"/parent/feedback?" + studentQuery} className="rounded-md border border-brand-border px-4 py-2 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800">Show less</Link> : <Link href={"/parent/feedback?" + studentQuery + "&all=1"} className="rounded-md border border-brand-border px-4 py-2 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800">View more</Link>}
      </div> : null}

      <section className="space-y-3 border-t border-brand-border pt-5 dark:border-neutral-800">
        <h2 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">Assessment &amp; Report History</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {["Learning Snapshot", "Progress Review", "Learning Report"].map((name) => <article key={name} className="rounded-lg border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"><h3 className="text-sm font-semibold text-brand-deep-navy dark:text-neutral-100">{name}</h3><p className="mt-1 text-xs text-brand-muted dark:text-neutral-400">No published report yet.</p></article>)}
        </div>
      </section>
    </div>
  );
}
